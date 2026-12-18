// Desktop-only coded 3D shorts bridge. Copies studio files and runs
// voice.cjs / render.cjs (puppeteer-core + Chrome + ffmpeg) without a shell.

const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { normalizeShortsBrief, validateShortsBrief } = require('./shortsBrief');
const {
    assertInside,
    briefPath,
    copyStudioRecursive,
    defaultStudioRoot,
    depsReady,
    discoverChrome,
    nodeMeetsMinimum,
    projectDir,
    sanitizeProjectId,
    shortsStorePaths,
    toolOnPath,
} = require('./shortsPaths');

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
        throw new Error('Create a Shorts project first');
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
    if (activeChild) throw new Error('A Shorts task is already running');
    const nodeBin = resolveNodeBinary();
    return new Promise((resolve, reject) => {
        let settled = false;
        const startedAt = Date.now();
        const send = (extra = {}) => {
            onProgress?.({
                engine: 'shorts',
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
                reject(new Error(output || `Shorts task exited ${code}`));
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
        try {
            require(path.join(projectPath, 'ensure-vendor.cjs')).ensure();
        } catch {
            /* vendor copy optional until npm installed */
        }
        return { ok: true, skipped: true, depsReady: true };
    }
    const npmBin = resolveNpmBinary();
    onProgress?.({ engine: 'shorts', task: 'deps', status: 'deps', progress: 0 });
    if (activeChild) throw new Error('A Shorts task is already running');
    const hasLock = fs.existsSync(path.join(projectPath, 'package-lock.json'));
    const npmArgs = hasLock
        ? ['ci', '--ignore-scripts']
        : ['install', '--ignore-scripts'];
    await new Promise((resolve, reject) => {
        let settled = false;
        const child = spawnImpl(npmBin, npmArgs, {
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
                reject(new Error(errText.trim() || `npm ${npmArgs[0]} exited ${code}`));
                return;
            }
            resolve();
        });
    });
    try {
        require(path.join(projectPath, 'ensure-vendor.cjs')).ensure();
    } catch (err) {
        throw new Error(`three vendor copy failed: ${err.message || err}`);
    }
    onProgress?.({ engine: 'shorts', task: 'deps', status: 'done', progress: 1 });
    return { ok: true, skipped: false, depsReady: depsReady(projectPath) };
}

function createHandlers(options) {
    const store = () => shortsStorePaths(options.userDataPath);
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
                hasBrief: hasProject && fs.existsSync(briefPath(projectPath)),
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
            const id = sanitizeProjectId(params.projectId || params.id || `shorts-${Date.now()}`);
            const projectPath = projectDir(paths.projectsRoot, id);
            if (fs.existsSync(projectPath)) {
                fs.rmSync(projectPath, { recursive: true, force: true });
            }
            const copied = copyStudioRecursive({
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
                briefPath: copied.briefPath,
            };
        },

        saveBrief(params = {}) {
            const projectPath = requireProject(store());
            const brief = validateShortsBrief(params.brief || params);
            const target = assertInside(projectPath, briefPath(projectPath));
            fs.writeFileSync(target, JSON.stringify(brief, null, 2));
            return { ok: true, briefPath: target, brief };
        },

        getBrief() {
            const projectPath = requireProject(store());
            const target = assertInside(projectPath, briefPath(projectPath));
            if (!fs.existsSync(target)) {
                return { ok: true, brief: null, briefPath: target };
            }
            const brief = normalizeShortsBrief(JSON.parse(fs.readFileSync(target, 'utf8')));
            return { ok: true, brief, briefPath: target };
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

        async voice(params = {}) {
            const projectPath = requireProject(store());
            await ensureDeps({ projectPath, spawnImpl, onProgress: sendProgress });
            if (params.brief) {
                handlers.saveBrief({ brief: params.brief });
            }
            const voiceScript = path.join(projectPath, 'voice.cjs');
            const chrome = discoverChrome();
            const result = await spawnNode({
                args: [voiceScript],
                cwd: projectPath,
                spawnImpl,
                onProgress: sendProgress,
                task: 'voice',
                env: {
                    ...process.env,
                    ...(chrome ? { CHROME: chrome } : {}),
                    ...(params.voice ? { SHORTS_VOICE: String(params.voice) } : {}),
                    ...(params.rate ? { SHORTS_RATE: String(params.rate) } : {}),
                },
            });
            // mix after voice
            const mixScript = path.join(projectPath, 'make-audio.cjs');
            if (fs.existsSync(mixScript)) {
                await spawnNode({
                    args: [mixScript],
                    cwd: projectPath,
                    spawnImpl,
                    onProgress: sendProgress,
                    task: 'mix',
                });
            }
            sendProgress({ engine: 'shorts', task: 'voice', status: 'done', progress: 1 });
            return { ok: true, output: result.output };
        },

        async stills(params = {}) {
            const projectPath = requireProject(store());
            await ensureDeps({ projectPath, spawnImpl, onProgress: sendProgress });
            if (params.brief) handlers.saveBrief({ brief: params.brief });
            const renderScript = path.join(projectPath, 'render.cjs');
            const chrome = discoverChrome();
            const result = await spawnNode({
                args: [renderScript, 'stills'],
                cwd: projectPath,
                spawnImpl,
                onProgress: sendProgress,
                task: 'stills',
                env: {
                    ...process.env,
                    ...(chrome ? { CHROME: chrome } : {}),
                },
            });
            const outDir = path.join(projectPath, 'out');
            const frames = [];
            if (fs.existsSync(outDir)) {
                for (const name of fs.readdirSync(outDir).sort()) {
                    if (!name.startsWith('still-') || !name.endsWith('.jpg')) continue;
                    frames.push(path.join(outDir, name));
                }
            }
            const sheetUrls = frames.slice(0, 12).map((f) => {
                const img = fs.readFileSync(f);
                return `data:image/jpeg;base64,${img.toString('base64')}`;
            });
            sendProgress({ engine: 'shorts', task: 'stills', status: 'done', progress: 1 });
            return { ok: true, frames, sheetUrls, output: result.output };
        },

        async render(params = {}) {
            const projectPath = requireProject(store());
            await ensureDeps({ projectPath, spawnImpl, onProgress: sendProgress });
            if (params.brief) handlers.saveBrief({ brief: params.brief });
            const renderScript = path.join(projectPath, 'render.cjs');
            const chrome = discoverChrome();
            const args = [renderScript, 'render', '--replace', '--name', 'shorts-render'];
            if (params.audio) args.push('--audio', String(params.audio));
            const result = await spawnNode({
                args,
                cwd: projectPath,
                spawnImpl,
                onProgress: sendProgress,
                task: 'render',
                env: {
                    ...process.env,
                    ...(chrome ? { CHROME: chrome } : {}),
                },
            });
            const videoPath = path.join(projectPath, 'out', 'shorts-render.mp4');
            let missing = true;
            try {
                const st = fs.statSync(videoPath);
                missing = !st.isFile() || st.size === 0;
            } catch {
                missing = true;
            }
            sendProgress({ engine: 'shorts', task: 'render', status: 'done', progress: 1 });
            return {
                ok: !missing,
                missing,
                videoPath: missing ? '' : videoPath,
                fileUrl: missing ? '' : pathToFileURL(videoPath).href,
                output: result.output,
                message: missing ? 'render finished without an mp4' : '',
            };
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

    ipcMain.handle('shorts:get-status', () => handlers.getStatus());
    ipcMain.handle('shorts:new-project', (_event, params) => handlers.newProject(params || {}));
    ipcMain.handle('shorts:save-brief', (_event, params) => handlers.saveBrief(params || {}));
    ipcMain.handle('shorts:get-brief', () => handlers.getBrief());
    ipcMain.handle('shorts:ensure-deps', (_event, params) => handlers.ensureDeps(params || {}));
    ipcMain.handle('shorts:voice', (_event, params) => handlers.voice(params || {}));
    ipcMain.handle('shorts:stills', (_event, params) => handlers.stills(params || {}));
    ipcMain.handle('shorts:render', (_event, params) => handlers.render(params || {}));
    ipcMain.handle('shorts:open-output', (_event, outPath) => handlers.openOutput(outPath));
    ipcMain.handle('shorts:cancel', () => handlers.cancel());
}

module.exports = {
    register,
    createHandlers,
    shortsStorePaths,
    ensureDeps,
    cancelTasks,
    resolveNodeBinary,
};
