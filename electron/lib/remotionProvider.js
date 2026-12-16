// Desktop-only Remotion bridge. Copies the fixed explainer template into
// userData, installs deps once, then renders with the Remotion CLI (no shell).

const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { resolveLocalAiPaths } = require('./localInferencePaths');
const {
    stubProps,
    normalizeProps,
    validateProps,
    planRenderArgs,
} = require('./remotionScene');

const COMPOSITION_ID = 'Explainer';
const ENTRY_REL = path.join('src', 'index.js');
const TEMPLATE_FILES = [
    'package.json',
    'remotion.config.js',
    path.join('src', 'index.js'),
    path.join('src', 'Root.js'),
    path.join('src', 'Explainer.js'),
];

let activeChild = null;

function remotionPaths(userDataPath, env = process.env) {
    const { dataDir } = resolveLocalAiPaths({ userDataPath, env });
    const root = path.join(dataDir, 'remotion');
    return {
        dataDir,
        root,
        configPath: path.join(dataDir, 'remotion.json'),
        projectDir: path.join(root, 'project'),
        outDir: path.join(root, 'out'),
        propsPath: path.join(root, 'props.json'),
    };
}

function defaultTemplateRoot(repoRoot) {
    return path.join(repoRoot, 'electron', 'lib', 'remotion-template');
}

function resolveRepoRoot() {
    return path.resolve(__dirname, '..', '..');
}

function readConfig(configPath) {
    try {
        const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
        return {};
    }
}

function writeConfig(configPath, config) {
    fs.mkdirSync(path.dirname(configPath), { recursive: true });
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
}

function resolveNodeBinary() {
    if (typeof process.env.NODE_BINARY === 'string' && process.env.NODE_BINARY.trim()) {
        return process.env.NODE_BINARY.trim();
    }
    if (process.versions.electron) return 'node';
    return process.execPath;
}

function resolveNpmBinary() {
    if (typeof process.env.NPM_BINARY === 'string' && process.env.NPM_BINARY.trim()) {
        return process.env.NPM_BINARY.trim();
    }
    return process.platform === 'win32' ? 'npm.cmd' : 'npm';
}

function depsReady(projectDir) {
    return fs.existsSync(path.join(projectDir, 'node_modules', 'remotion'))
        && fs.existsSync(path.join(projectDir, 'node_modules', '@remotion', 'cli'));
}

function remotionCliPath(projectDir) {
    return path.join(projectDir, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
}

function copyTemplate({ templateRoot, projectDir }) {
    fs.mkdirSync(projectDir, { recursive: true });
    for (const rel of TEMPLATE_FILES) {
        const from = path.join(templateRoot, rel);
        const to = path.join(projectDir, rel);
        if (!fs.existsSync(from)) {
            throw new Error(`Remotion template file missing: ${rel}`);
        }
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.copyFileSync(from, to);
    }
    return { projectDir };
}

function cancelTasks() {
    if (activeChild) {
        try {
            if (process.platform === 'win32') {
                spawn('taskkill', ['/pid', String(activeChild.pid), '/T', '/F'], {
                    shell: false,
                    stdio: 'ignore',
                    windowsHide: true,
                });
            } else {
                activeChild.kill('SIGTERM');
            }
        } catch {
            try { activeChild.kill('SIGTERM'); } catch { /* ignore */ }
        }
        activeChild = null;
    }
    return { ok: true };
}

function probeNode(spawnSyncImpl = spawnSync) {
    const nodeBin = resolveNodeBinary();
    try {
        const result = spawnSyncImpl(nodeBin, ['-v'], {
            encoding: 'utf8',
            windowsHide: true,
            shell: false,
        });
        if (result.status !== 0) {
            return {
                ok: false,
                nodePath: nodeBin,
                error: (result.stderr || result.stdout || 'node probe failed').toString().trim(),
            };
        }
        const version = (result.stdout || '').toString().trim() || 'unknown';
        return { ok: true, nodePath: nodeBin, version };
    } catch (error) {
        return {
            ok: false,
            nodePath: nodeBin,
            error: error.message || String(error),
        };
    }
}

function spawnTracked({
    bin,
    args,
    cwd,
    spawnImpl = spawn,
    onProgress,
    task,
    env = process.env,
}) {
    if (activeChild) throw new Error('A Remotion task is already running');
    return new Promise((resolve, reject) => {
        let settled = false;
        const startedAt = Date.now();
        const send = (extra = {}) => {
            onProgress?.({
                engine: 'remotion',
                task,
                status: task,
                progress: 0,
                elapsedMs: Date.now() - startedAt,
                ...extra,
            });
        };
        send({ status: 'starting' });
        const heartbeat = setInterval(() => send(), 5000);
        let child;
        try {
            child = spawnImpl(bin, args, {
                shell: false,
                cwd,
                windowsHide: true,
                env: { ...env },
            });
        } catch (err) {
            clearInterval(heartbeat);
            reject(err);
            return;
        }
        activeChild = child;
        let stdout = '';
        let stderr = '';
        child.stdout?.on('data', (d) => { stdout += d.toString(); });
        child.stderr?.on('data', (d) => { stderr += d.toString(); });
        child.on('error', (err) => {
            if (settled) return;
            settled = true;
            clearInterval(heartbeat);
            activeChild = null;
            reject(err);
        });
        child.on('close', (code) => {
            if (settled) return;
            settled = true;
            clearInterval(heartbeat);
            activeChild = null;
            const output = `${stdout}\n${stderr}`.trim();
            if (code !== 0) {
                reject(new Error(output || `Remotion task exited ${code}`));
                return;
            }
            resolve({ ok: true, output, code });
        });
    });
}

async function ensureProject({
    paths,
    templateRoot,
    spawnImpl = spawn,
    onProgress,
    forceDeps = false,
}) {
    copyTemplate({ templateRoot, projectDir: paths.projectDir });
    if (!forceDeps && depsReady(paths.projectDir)) {
        return { ok: true, skipped: true, depsReady: true, projectDir: paths.projectDir };
    }
    onProgress?.({ engine: 'remotion', task: 'deps', status: 'deps', progress: 0 });
    await spawnTracked({
        bin: resolveNpmBinary(),
        args: ['install', '--ignore-scripts', '--no-fund', '--no-audit'],
        cwd: paths.projectDir,
        spawnImpl,
        onProgress,
        task: 'deps',
    });
    if (!depsReady(paths.projectDir)) {
        throw new Error('Remotion dependencies did not install');
    }
    onProgress?.({ engine: 'remotion', task: 'deps', status: 'done', progress: 1 });
    return { ok: true, skipped: false, depsReady: true, projectDir: paths.projectDir };
}

function writePropsFile(propsPath, props) {
    const normalized = validateProps(props);
    fs.mkdirSync(path.dirname(propsPath), { recursive: true });
    fs.writeFileSync(propsPath, JSON.stringify(normalized, null, 2));
    return normalized;
}

/**
 * @param {{
 *   userDataPath: string,
 *   templateRoot?: string,
 *   openPath?: (target: string) => Promise<string>|string,
 *   onProgress?: (data: object) => void,
 *   spawnImpl?: typeof spawn,
 *   spawnSyncImpl?: typeof spawnSync,
 * }} options
 */
function createHandlers(options) {
    const store = () => remotionPaths(options.userDataPath);
    const sendProgress = (data) => options.onProgress?.(data);
    const spawnImpl = options.spawnImpl || spawn;
    const spawnSyncImpl = options.spawnSyncImpl || spawnSync;
    const templateRoot = () => options.templateRoot || defaultTemplateRoot(resolveRepoRoot());

    return {
        getStatus() {
            const paths = store();
            const probed = probeNode(spawnSyncImpl);
            return {
                ready: probed.ok,
                found: probed.ok,
                nodeOk: probed.ok,
                nodePath: probed.nodePath || '',
                nodeVersion: probed.version || '',
                projectDir: paths.projectDir,
                depsReady: depsReady(paths.projectDir),
                templateFound: fs.existsSync(path.join(templateRoot(), 'package.json')),
                props: normalizeProps(readConfig(paths.configPath).lastProps || stubProps()),
                desktopOnly: false,
            };
        },

        probe() {
            return probeNode(spawnSyncImpl);
        },

        async ensureDeps(params = {}) {
            const paths = store();
            return ensureProject({
                paths,
                templateRoot: templateRoot(),
                spawnImpl,
                onProgress: sendProgress,
                forceDeps: params.force === true,
            });
        },

        async render(params = {}) {
            if (activeChild) throw new Error('A Remotion task is already running');
            const paths = store();
            const props = writePropsFile(paths.propsPath, params.props || stubProps());
            writeConfig(paths.configPath, {
                ...readConfig(paths.configPath),
                lastProps: props,
            });

            await ensureProject({
                paths,
                templateRoot: templateRoot(),
                spawnImpl,
                onProgress: sendProgress,
            });

            fs.mkdirSync(paths.outDir, { recursive: true });
            const outPath = path.join(paths.outDir, `explainer-${Date.now()}.mp4`);
            const cli = remotionCliPath(paths.projectDir);
            if (!fs.existsSync(cli)) {
                throw new Error('Remotion CLI was not found after install');
            }
            const args = [
                cli,
                ...planRenderArgs({
                    entryFile: ENTRY_REL,
                    compositionId: COMPOSITION_ID,
                    outPath,
                    propsPath: paths.propsPath,
                }),
            ];
            sendProgress({ engine: 'remotion', task: 'render', status: 'render', progress: 0 });
            await spawnTracked({
                bin: resolveNodeBinary(),
                args,
                cwd: paths.projectDir,
                spawnImpl,
                onProgress: sendProgress,
                task: 'render',
            });

            if (!fs.existsSync(outPath)) {
                return {
                    missing: true,
                    kind: 'video',
                    message: 'Remotion finished but no mp4 was written',
                    outPath,
                };
            }
            sendProgress({ engine: 'remotion', task: 'render', status: 'done', progress: 1 });
            return {
                ok: true,
                kind: 'video',
                outPath,
                fileUrl: pathToFileURL(outPath).href,
                props,
            };
        },

        openOutput(outPath) {
            if (typeof outPath !== 'string' || !outPath.trim()) {
                throw new Error('outPath is required');
            }
            if (typeof options.openPath === 'function') {
                return options.openPath(outPath);
            }
            return outPath;
        },

        cancel() {
            return cancelTasks();
        },
    };
}

function register() {
    const { app, BrowserWindow, ipcMain, shell } = require('electron');
    const handlers = createHandlers({
        userDataPath: app.getPath('userData'),
        openPath: (target) => shell.openPath(target),
        onProgress: (data) => {
            const win = BrowserWindow.getAllWindows()[0] || null;
            win?.webContents.send('local-ai:progress', data);
        },
    });

    ipcMain.handle('remotion:get-status', () => handlers.getStatus());
    ipcMain.handle('remotion:probe', () => handlers.probe());
    ipcMain.handle('remotion:ensure-deps', (_event, params) => handlers.ensureDeps(params || {}));
    ipcMain.handle('remotion:render', (_event, params) => handlers.render(params || {}));
    ipcMain.handle('remotion:open-output', (_event, outPath) => handlers.openOutput(outPath));
    ipcMain.handle('remotion:cancel', () => handlers.cancel());
}

module.exports = {
    register,
    createHandlers,
    remotionPaths,
    copyTemplate,
    depsReady,
    probeNode,
    cancelTasks,
    COMPOSITION_ID,
};
