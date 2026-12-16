// Desktop-only Finn / kutzergast bridge. Copies studio files and runs
// `node render.cjs` (puppeteer-core + Chrome/Edge + ffmpeg) without a shell.

const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const {
    assertInside,
    copyStudio,
    defaultStudioRoot,
    depsReady,
    discoverChrome,
    episodePath,
    finnStorePaths,
    nodeMeetsMinimum,
    parseFrameTimes,
    planRenderArgs,
    productionPath,
    projectDir,
    sanitizeFilmName,
    sanitizeProjectId,
    toolOnPath,
} = require('./finnPaths');

let activeChild = null;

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

function resolveRepoRoot() {
    return path.resolve(__dirname, '..', '..');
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

function resolveProject(store) {
    const cfg = readConfig(store.configPath);
    const id = typeof cfg.projectId === 'string' ? cfg.projectId.trim() : '';
    if (!id) return '';
    return projectDir(store.projectsRoot, id);
}

function requireProject(store) {
    const projectPath = resolveProject(store);
    if (!projectPath || !fs.existsSync(projectPath)) {
        throw new Error('Create a Finn project first');
    }
    return projectPath;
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

function spawnNode({
    args,
    cwd,
    spawnImpl = spawn,
    onProgress,
    task,
    env = process.env,
}) {
    if (activeChild) throw new Error('A Finn task is already running');
    const nodeBin = resolveNodeBinary();
    return new Promise((resolve, reject) => {
        let settled = false;
        const startedAt = Date.now();
        const send = (extra = {}) => {
            onProgress?.({
                engine: 'finn',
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
            child = spawnImpl(nodeBin, args, {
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
                reject(new Error(output || `Finn task exited ${code}`));
                return;
            }
            resolve({ ok: true, output, code });
        });
    });
}

async function ensureDeps({
    projectPath,
    spawnImpl = spawn,
    onProgress,
    force = false,
}) {
    if (!force && depsReady(projectPath)) {
        return { ok: true, skipped: true, depsReady: true };
    }
    const npmBin = resolveNpmBinary();
    onProgress?.({ engine: 'finn', task: 'deps', status: 'deps', progress: 0 });
    if (activeChild) throw new Error('A Finn task is already running');
    await new Promise((resolve, reject) => {
        let settled = false;
        const child = spawnImpl(npmBin, ['ci', '--ignore-scripts'], {
            shell: false,
            cwd: projectPath,
            windowsHide: true,
            env: { ...process.env },
        });
        activeChild = child;
        let errText = '';
        child.stderr?.on('data', (d) => { errText += d.toString(); });
        child.on('error', (err) => {
            if (settled) return;
            settled = true;
            activeChild = null;
            reject(err);
        });
        child.on('close', (code) => {
            if (settled) return;
            settled = true;
            activeChild = null;
            if (code !== 0) {
                reject(new Error(errText.trim() || `npm ci exited ${code}`));
                return;
            }
            resolve();
        });
    });
    onProgress?.({ engine: 'finn', task: 'deps', status: 'done', progress: 1 });
    return { ok: true, skipped: false, depsReady: depsReady(projectPath) };
}

/**
 * @param {{
 *   userDataPath: string,
 *   studioRoot?: string,
 *   openPath?: (target: string) => Promise<string>|string,
 *   onProgress?: (data: object) => void,
 *   spawnImpl?: typeof spawn,
 *   spawnSyncImpl?: typeof spawnSync,
 * }} options
 */
function createHandlers(options) {
    const store = () => finnStorePaths(options.userDataPath);
    const sendProgress = (data) => options.onProgress?.(data);
    const spawnImpl = options.spawnImpl || spawn;
    const spawnSyncImpl = options.spawnSyncImpl || spawnSync;
    const studioRoot = () => options.studioRoot || defaultStudioRoot(resolveRepoRoot());

    const handlers = {
        getStatus() {
            const paths = store();
            const projectPath = resolveProject(paths);
            const hasProject = Boolean(projectPath && fs.existsSync(projectPath));
            const chromePath = discoverChrome(process.env);
            return {
                ready: true,
                studioRoot: studioRoot(),
                studioFound: fs.existsSync(studioRoot()),
                projectId: readConfig(paths.configPath).projectId || '',
                projectPath: hasProject ? projectPath : '',
                hasEpisode: hasProject && fs.existsSync(episodePath(projectPath)),
                depsReady: hasProject ? depsReady(projectPath) : false,
                nodeVersion: process.versions.node,
                nodeOk: nodeMeetsMinimum(),
                ffmpegOk: toolOnPath('ffmpeg', spawnSyncImpl),
                ffprobeOk: toolOnPath('ffprobe', spawnSyncImpl),
                chromePath,
                chromeOk: Boolean(chromePath),
            };
        },

        newProject(params = {}) {
            const paths = store();
            const id = sanitizeProjectId(params.projectId || params.id || `finn-${Date.now()}`);
            const projectPath = projectDir(paths.projectsRoot, id);
            if (fs.existsSync(projectPath)) {
                fs.rmSync(projectPath, { recursive: true, force: true });
            }
            const copied = copyStudio({
                studioRoot: studioRoot(),
                projectPath,
            });
            writeConfig(paths.configPath, {
                ...readConfig(paths.configPath),
                projectId: id,
                projectPath: copied.projectPath,
            });
            return {
                ok: true,
                projectId: id,
                projectPath: copied.projectPath,
                episodePath: copied.episodePath,
                productionPath: copied.productionPath,
            };
        },

        setProject(params = {}) {
            const paths = store();
            const id = sanitizeProjectId(params.projectId || params.id || '');
            const projectPath = projectDir(paths.projectsRoot, id);
            if (!fs.existsSync(projectPath)) {
                throw new Error('Finn project was not found');
            }
            writeConfig(paths.configPath, {
                ...readConfig(paths.configPath),
                projectId: id,
                projectPath: path.resolve(projectPath),
            });
            return handlers.getStatus();
        },

        getEpisode() {
            const projectPath = requireProject(store());
            const ep = assertInside(projectPath, episodePath(projectPath));
            const prod = assertInside(projectPath, productionPath(projectPath));
            return {
                ok: true,
                episodePath: ep,
                productionPath: prod,
                episode: fs.existsSync(ep) ? fs.readFileSync(ep, 'utf8') : '',
                production: fs.existsSync(prod) ? fs.readFileSync(prod, 'utf8') : '',
            };
        },

        writeEpisode(params = {}) {
            const projectPath = requireProject(store());
            const epContent = typeof params.episode === 'string' ? params.episode : '';
            const prodContent = typeof params.production === 'string' ? params.production : null;
            if (!epContent.trim()) throw new Error('episode.js content is required');
            if (epContent.length > 2 * 1024 * 1024) throw new Error('episode.js is too large');
            const ep = assertInside(projectPath, episodePath(projectPath));
            fs.writeFileSync(ep, epContent, 'utf8');
            let prodPath = productionPath(projectPath);
            if (prodContent != null) {
                if (prodContent.length > 512 * 1024) throw new Error('production.json is too large');
                if (prodContent.trim()) {
                    JSON.parse(prodContent);
                }
                prodPath = assertInside(projectPath, productionPath(projectPath));
                fs.writeFileSync(prodPath, prodContent, 'utf8');
            }
            return { ok: true, episodePath: ep, productionPath: prodPath };
        },

        async ensureDeps(params = {}) {
            const projectPath = requireProject(store());
            return ensureDeps({
                projectPath,
                spawnImpl,
                onProgress: sendProgress,
                force: params.force === true,
            });
        },

        async frames(params = {}) {
            const projectPath = requireProject(store());
            await ensureDeps({ projectPath, spawnImpl, onProgress: sendProgress });
            const film = sanitizeFilmName(params.film);
            const times = parseFrameTimes(params.times ?? params.stills);
            const renderScript = path.join(projectPath, 'render.cjs');
            const args = planRenderArgs({ renderScript, mode: 'frames', film, times });
            const result = await spawnNode({
                args,
                cwd: projectPath,
                spawnImpl,
                onProgress: sendProgress,
                task: 'frames',
                env: {
                    ...process.env,
                    ...(discoverChrome() ? { CHROME: discoverChrome() } : {}),
                },
            });
            const outDir = path.join(projectPath, 'out');
            const frames = [];
            if (fs.existsSync(outDir)) {
                for (const name of fs.readdirSync(outDir).sort()) {
                    if (!name.startsWith(`${film}-`) || !name.endsWith('.jpg')) continue;
                    frames.push(path.join(outDir, name));
                }
            }
            let sheetUrl = '';
            if (frames[0] && fs.existsSync(frames[0])) {
                const img = fs.readFileSync(frames[0]);
                sheetUrl = `data:image/jpeg;base64,${img.toString('base64')}`;
            }
            sendProgress({ engine: 'finn', task: 'frames', status: 'done', progress: 1 });
            return {
                ok: true,
                film,
                times,
                frames,
                sheetUrl,
                output: result.output,
            };
        },

        async proof(params = {}) {
            return runExport({ mode: 'proof', params, projectPath: requireProject(store()) });
        },

        async render(params = {}) {
            return runExport({ mode: 'render', params, projectPath: requireProject(store()) });
        },

        openOutput(outPath) {
            const projectPath = requireProject(store());
            const target = assertInside(projectPath, outPath || path.join(projectPath, 'out'));
            if (typeof options.openPath !== 'function') return '';
            return options.openPath(target);
        },

        cancel() {
            return cancelTasks();
        },
    };

    async function runExport({ mode, params = {}, projectPath }) {
        await ensureDeps({ projectPath, spawnImpl, onProgress: sendProgress });
        const film = sanitizeFilmName(params.film);
        const renderScript = path.join(projectPath, 'render.cjs');
        const args = planRenderArgs({
            renderScript,
            mode,
            film,
            audio: params.audio,
            replace: params.replace !== false,
            name: params.name,
        });
        const chrome = discoverChrome();
        const result = await spawnNode({
            args,
            cwd: projectPath,
            spawnImpl,
            onProgress: sendProgress,
            task: mode,
            env: {
                ...process.env,
                ...(chrome ? { CHROME: chrome } : {}),
            },
        });
        const outDir = path.join(projectPath, 'out');
        let videoPath = '';
        if (fs.existsSync(outDir)) {
            const mp4s = fs.readdirSync(outDir)
                .filter((n) => n.endsWith('.mp4') && !n.startsWith('.'))
                .map((n) => ({ n, m: fs.statSync(path.join(outDir, n)).mtimeMs }))
                .sort((a, b) => b.m - a.m);
            if (mp4s[0]) videoPath = path.join(outDir, mp4s[0].n);
        }
        let missing = true;
        try {
            const st = fs.statSync(videoPath);
            missing = !st.isFile() || st.size === 0;
        } catch {
            missing = true;
        }
        sendProgress({ engine: 'finn', task: mode, status: 'done', progress: 1 });
        return {
            ok: !missing,
            missing,
            mode,
            film,
            videoPath,
            fileUrl: missing ? '' : pathToFileURL(videoPath).href,
            output: result.output,
            message: missing ? `${mode} finished without an mp4` : '',
        };
    }

    return handlers;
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

    ipcMain.handle('finn:get-status', () => handlers.getStatus());
    ipcMain.handle('finn:new-project', (_event, params) => handlers.newProject(params || {}));
    ipcMain.handle('finn:set-project', (_event, params) => handlers.setProject(params || {}));
    ipcMain.handle('finn:get-episode', () => handlers.getEpisode());
    ipcMain.handle('finn:write-episode', (_event, params) => handlers.writeEpisode(params || {}));
    ipcMain.handle('finn:ensure-deps', (_event, params) => handlers.ensureDeps(params || {}));
    ipcMain.handle('finn:frames', (_event, params) => handlers.frames(params || {}));
    ipcMain.handle('finn:proof', (_event, params) => handlers.proof(params || {}));
    ipcMain.handle('finn:render', (_event, params) => handlers.render(params || {}));
    ipcMain.handle('finn:open-output', (_event, outPath) => handlers.openOutput(outPath));
    ipcMain.handle('finn:cancel', () => handlers.cancel());
}

module.exports = {
    register,
    createHandlers,
    finnStorePaths,
    ensureDeps,
    cancelTasks,
    resolveNodeBinary,
};
