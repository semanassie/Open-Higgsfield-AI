// Desktop-only Manim bridge. Uses a local manim binary if present; never installs it.

const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { resolveLocalAiPaths } = require('./localInferencePaths');
const {
    stubProps,
    validateProps,
    buildScriptSource,
    planRenderArgs,
    discoverBinary,
    missingBinaryMessage,
} = require('./manimScene');

let activeChild = null;

function manimPaths(userDataPath, env = process.env) {
    const { dataDir } = resolveLocalAiPaths({ userDataPath, env });
    const root = path.join(dataDir, 'manim');
    return {
        dataDir,
        root,
        configPath: path.join(dataDir, 'manim.json'),
        scriptsRoot: path.join(root, 'scripts'),
        mediaRoot: path.join(root, 'media'),
        outDir: path.join(root, 'out'),
    };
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

function resolveBinary(paths, env = process.env) {
    const savedPath = readConfig(paths.configPath).binaryPath || '';
    return discoverBinary({
        platform: process.platform,
        env,
        savedPath,
        existsSync: (candidate) => fs.existsSync(candidate),
    });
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

function probeBinary(binaryPath, spawnSyncImpl = spawnSync) {
    if (!binaryPath) {
        return { ok: false, binaryPath: '', error: missingBinaryMessage() };
    }
    try {
        const result = spawnSyncImpl(binaryPath, ['--version'], {
            encoding: 'utf8',
            windowsHide: true,
            shell: false,
        });
        if (result.status !== 0) {
            return {
                ok: false,
                binaryPath,
                error: (result.stderr || result.stdout || 'manim probe failed').toString().trim(),
            };
        }
        const version = (result.stdout || result.stderr || '').toString().trim().split(/\r?\n/)[0] || 'manim';
        return { ok: true, binaryPath, version };
    } catch (error) {
        return { ok: false, binaryPath, error: error.message || String(error) };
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
    if (activeChild) throw new Error('A Manim task is already running');
    return new Promise((resolve, reject) => {
        let settled = false;
        const startedAt = Date.now();
        const send = (extra = {}) => {
            onProgress?.({
                engine: 'manim',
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
                reject(new Error(output || `Manim exited ${code}`));
                return;
            }
            resolve({ ok: true, output, code, stdout, stderr });
        });
    });
}

function findNewestMp4(root) {
    if (!fs.existsSync(root)) return '';
    let best = '';
    let bestMtime = 0;
    const walk = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                walk(full);
                continue;
            }
            if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.mp4')) continue;
            const stat = fs.statSync(full);
            if (stat.mtimeMs >= bestMtime) {
                bestMtime = stat.mtimeMs;
                best = full;
            }
        }
    };
    walk(root);
    return best;
}

/**
 * @param {{
 *   userDataPath: string,
 *   openPath?: (target: string) => Promise<string>|string,
 *   onProgress?: (data: object) => void,
 *   spawnImpl?: typeof spawn,
 *   spawnSyncImpl?: typeof spawnSync,
 * }} options
 */
function createHandlers(options) {
    const store = () => manimPaths(options.userDataPath);
    const sendProgress = (data) => options.onProgress?.(data);
    const spawnImpl = options.spawnImpl || spawn;
    const spawnSyncImpl = options.spawnSyncImpl || spawnSync;

    return {
        getStatus() {
            const paths = store();
            const binaryPath = resolveBinary(paths);
            return {
                found: Boolean(binaryPath),
                binaryPath: binaryPath || '',
                ready: Boolean(binaryPath),
                desktopOnly: false,
            };
        },

        setBinaryPath(binaryPath) {
            const paths = store();
            const next = typeof binaryPath === 'string' ? binaryPath.trim() : '';
            writeConfig(paths.configPath, {
                ...readConfig(paths.configPath),
                binaryPath: next,
            });
            return { ok: true, binaryPath: next };
        },

        probe() {
            const paths = store();
            const binaryPath = resolveBinary(paths);
            if (!binaryPath) {
                return { ok: false, binaryPath: '', error: missingBinaryMessage() };
            }
            return probeBinary(binaryPath, spawnSyncImpl);
        },

        async render(params = {}) {
            if (activeChild) throw new Error('A Manim task is already running');
            const paths = store();
            const binaryPath = resolveBinary(paths);
            const probed = probeBinary(binaryPath, spawnSyncImpl);
            if (!probed.ok) throw new Error(probed.error || missingBinaryMessage());

            const props = validateProps(params.props || stubProps());
            fs.mkdirSync(paths.scriptsRoot, { recursive: true });
            fs.mkdirSync(paths.mediaRoot, { recursive: true });
            fs.mkdirSync(paths.outDir, { recursive: true });

            const scriptPath = path.join(paths.scriptsRoot, `scene-${Date.now()}.py`);
            fs.writeFileSync(scriptPath, buildScriptSource(props), 'utf8');
            writeConfig(paths.configPath, {
                ...readConfig(paths.configPath),
                lastProps: props,
                lastScript: scriptPath,
            });

            const args = planRenderArgs({ scriptPath, mediaDir: paths.mediaRoot });
            sendProgress({ engine: 'manim', task: 'render', status: 'render', progress: 0 });
            await spawnTracked({
                bin: binaryPath,
                args,
                cwd: paths.root,
                spawnImpl,
                onProgress: sendProgress,
                task: 'render',
            });

            const produced = findNewestMp4(paths.mediaRoot) || findNewestMp4(paths.root);
            if (!produced) {
                return {
                    missing: true,
                    kind: 'video',
                    message: 'Manim finished but no mp4 was found',
                    scriptPath,
                };
            }

            const outPath = path.join(paths.outDir, path.basename(produced));
            fs.copyFileSync(produced, outPath);
            sendProgress({ engine: 'manim', task: 'render', status: 'done', progress: 1 });
            return {
                ok: true,
                kind: 'video',
                outPath,
                fileUrl: pathToFileURL(outPath).href,
                scriptPath,
                props,
                version: probed.version,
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

    ipcMain.handle('manim:get-status', () => handlers.getStatus());
    ipcMain.handle('manim:set-binary-path', (_event, binaryPath) => handlers.setBinaryPath(binaryPath));
    ipcMain.handle('manim:probe', () => handlers.probe());
    ipcMain.handle('manim:render', (_event, params) => handlers.render(params || {}));
    ipcMain.handle('manim:open-output', (_event, outPath) => handlers.openOutput(outPath));
    ipcMain.handle('manim:cancel', () => handlers.cancel());
}

module.exports = {
    register,
    createHandlers,
    manimPaths,
    resolveBinary,
    probeBinary,
    cancelTasks,
};
