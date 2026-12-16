// Desktop-only map-explainer bridge. Electron copies the skill template and
// runs `node render.cjs` (Playwright + ffmpeg) without a shell.

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const {
    assertInside,
    copyTemplate,
    defaultTemplateRoot,
    filmPath,
    mapStorePaths,
    parseStillTimes,
    planNodeArgs,
    playwrightReady,
    projectDir,
    sanitizeProjectId,
} = require('./mapPaths');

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
    // electron/lib -> repo root (open-higgsfield-ai)
    return path.resolve(__dirname, '..', '..');
}

function resolveNodeBinary() {
    if (typeof process.env.NODE_BINARY === 'string' && process.env.NODE_BINARY.trim()) {
        return process.env.NODE_BINARY.trim();
    }
    // Under Electron, process.execPath is Electron itself.
    if (process.versions.electron) return 'node';
    return process.execPath;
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
        throw new Error('Create a map project first');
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
    if (activeChild) throw new Error('A map task is already running');
    const nodeBin = resolveNodeBinary();
    return new Promise((resolve, reject) => {
        let settled = false;
        const startedAt = Date.now();
        const send = (extra = {}) => {
            onProgress?.({
                engine: 'map',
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
        let output = '';
        const collect = (chunk) => { output += chunk.toString(); };
        child.stdout?.on('data', collect);
        child.stderr?.on('data', collect);
        const finish = (fn, value) => {
            if (settled) return;
            settled = true;
            clearInterval(heartbeat);
            if (activeChild === child) activeChild = null;
            fn(value);
        };
        child.on('error', (err) => finish(reject, err));
        child.on('close', (code) => {
            if (code !== 0) {
                const tail = output.trim().split('\n').slice(-40).join('\n');
                finish(reject, new Error(tail || `node exited ${code ?? 'signal'}`));
                return;
            }
            finish(resolve, { output: output.trim() });
        });
    });
}

function spawnTool({
    command,
    args,
    cwd,
    spawnImpl = spawn,
    onProgress,
    task,
}) {
    if (activeChild) throw new Error('A map task is already running');
    return new Promise((resolve, reject) => {
        let settled = false;
        const startedAt = Date.now();
        const send = (extra = {}) => {
            onProgress?.({
                engine: 'map',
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
            child = spawnImpl(command, args, {
                shell: false,
                cwd,
                windowsHide: true,
                env: { ...process.env },
            });
        } catch (err) {
            clearInterval(heartbeat);
            reject(err);
            return;
        }
        activeChild = child;
        let output = '';
        const collect = (chunk) => { output += chunk.toString(); };
        child.stdout?.on('data', collect);
        child.stderr?.on('data', collect);
        const finish = (fn, value) => {
            if (settled) return;
            settled = true;
            clearInterval(heartbeat);
            if (activeChild === child) activeChild = null;
            fn(value);
        };
        child.on('error', (err) => finish(reject, err));
        child.on('close', (code) => {
            if (code !== 0) {
                const tail = output.trim().split('\n').slice(-40).join('\n');
                finish(reject, new Error(tail || `${command} exited ${code ?? 'signal'}`));
                return;
            }
            finish(resolve, { output: output.trim() });
        });
    });
}

async function ensurePlaywright({
    projectPath,
    spawnImpl = spawn,
    onProgress,
    force = false,
}) {
    if (!force && playwrightReady(projectPath)) {
        return { ok: true, installed: false };
    }
    onProgress?.({ engine: 'map', task: 'playwright', status: 'installing', progress: 0 });
    const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    await spawnTool({
        command: npmCmd,
        args: ['i', 'playwright'],
        cwd: projectPath,
        spawnImpl,
        onProgress,
        task: 'playwright-npm',
    });
    await spawnTool({
        command: npxCmd,
        args: ['playwright', 'install', 'chromium'],
        cwd: projectPath,
        spawnImpl,
        onProgress,
        task: 'playwright-chromium',
    });
    onProgress?.({ engine: 'map', task: 'playwright', status: 'done', progress: 1 });
    return { ok: true, installed: true };
}

/**
 * @param {{
 *   userDataPath: string,
 *   templateRoot?: string,
 *   openPath?: (target: string) => Promise<string>|string,
 *   onProgress?: (data: object) => void,
 *   spawnImpl?: typeof spawn,
 * }} options
 */
function createHandlers(options) {
    const store = () => mapStorePaths(options.userDataPath);
    const sendProgress = (data) => options.onProgress?.(data);
    const spawnImpl = options.spawnImpl || spawn;
    const templateRoot = () => options.templateRoot || defaultTemplateRoot(resolveRepoRoot());

    const handlers = {
        getStatus() {
            const paths = store();
            const projectPath = resolveProject(paths);
            const hasProject = Boolean(projectPath && fs.existsSync(projectPath));
            const film = hasProject ? filmPath(projectPath) : '';
            return {
                ready: true,
                templateRoot: templateRoot(),
                templateFound: fs.existsSync(templateRoot()),
                projectId: readConfig(paths.configPath).projectId || '',
                projectPath: hasProject ? projectPath : '',
                hasFilm: Boolean(film && fs.existsSync(film)),
                playwrightReady: hasProject ? playwrightReady(projectPath) : false,
                sheetPath: hasProject ? path.join(projectPath, 'out', 'sheet.jpg') : '',
                videoPath: hasProject ? path.join(projectPath, 'out', 'video.mp4') : '',
            };
        },

        newProject(params = {}) {
            const paths = store();
            const id = sanitizeProjectId(params.projectId || params.id || `map-${Date.now()}`);
            const projectPath = projectDir(paths.projectsRoot, id);
            if (fs.existsSync(projectPath)) {
                fs.rmSync(projectPath, { recursive: true, force: true });
            }
            const copied = copyTemplate({
                templateRoot: templateRoot(),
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
                filmPath: copied.filmPath,
            };
        },

        setProject(params = {}) {
            const paths = store();
            const id = sanitizeProjectId(params.projectId || params.id || '');
            const projectPath = projectDir(paths.projectsRoot, id);
            if (!fs.existsSync(projectPath)) {
                throw new Error('map project was not found');
            }
            writeConfig(paths.configPath, {
                ...readConfig(paths.configPath),
                projectId: id,
                projectPath: path.resolve(projectPath),
            });
            return handlers.getStatus();
        },

        getFilm() {
            const projectPath = requireProject(store());
            const target = assertInside(projectPath, filmPath(projectPath));
            return {
                ok: true,
                path: target,
                content: fs.readFileSync(target, 'utf8'),
            };
        },

        writeFilm(params = {}) {
            const content = typeof params.content === 'string' ? params.content : '';
            if (!content.trim()) throw new Error('film.js content is required');
            if (content.length > 2 * 1024 * 1024) throw new Error('film.js is too large');
            const projectPath = requireProject(store());
            const target = assertInside(projectPath, filmPath(projectPath));
            fs.writeFileSync(target, content, 'utf8');
            return { ok: true, path: target };
        },

        async ensurePlaywright(params = {}) {
            const projectPath = requireProject(store());
            return ensurePlaywright({
                projectPath,
                spawnImpl,
                onProgress: sendProgress,
                force: params.force === true,
            });
        },

        async stills(params = {}) {
            const projectPath = requireProject(store());
            await ensurePlaywright({ projectPath, spawnImpl, onProgress: sendProgress });
            const times = parseStillTimes(params.times ?? params.stills);
            const renderScript = path.join(projectPath, 'render.cjs');
            const args = planNodeArgs({ renderScript, mode: 'stills', stills: times });
            const result = await spawnNode({
                args,
                cwd: projectPath,
                spawnImpl,
                onProgress: sendProgress,
                task: 'stills',
            });
            const sheetPath = path.join(projectPath, 'out', 'sheet.jpg');
            let sheetUrl = '';
            if (fs.existsSync(sheetPath)) {
                const img = fs.readFileSync(sheetPath);
                sheetUrl = `data:image/jpeg;base64,${img.toString('base64')}`;
            }
            sendProgress({ engine: 'map', task: 'stills', status: 'done', progress: 1 });
            return {
                ok: true,
                times,
                sheetPath,
                sheetUrl,
                output: result.output,
            };
        },

        async render() {
            const projectPath = requireProject(store());
            await ensurePlaywright({ projectPath, spawnImpl, onProgress: sendProgress });
            const renderScript = path.join(projectPath, 'render.cjs');
            const args = planNodeArgs({ renderScript, mode: 'full' });
            const result = await spawnNode({
                args,
                cwd: projectPath,
                spawnImpl,
                onProgress: sendProgress,
                task: 'render',
            });
            const videoPath = path.join(projectPath, 'out', 'video.mp4');
            let missing = false;
            try {
                const st = fs.statSync(videoPath);
                missing = !st.isFile() || st.size === 0;
            } catch {
                missing = true;
            }
            sendProgress({ engine: 'map', task: 'render', status: 'done', progress: 1 });
            return {
                ok: !missing,
                missing,
                videoPath,
                fileUrl: missing ? '' : pathToFileURL(videoPath).href,
                output: result.output,
                message: missing ? 'render finished without video.mp4' : '',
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

    ipcMain.handle('map:get-status', () => handlers.getStatus());
    ipcMain.handle('map:new-project', (_event, params) => handlers.newProject(params || {}));
    ipcMain.handle('map:set-project', (_event, params) => handlers.setProject(params || {}));
    ipcMain.handle('map:get-film', () => handlers.getFilm());
    ipcMain.handle('map:write-film', (_event, params) => handlers.writeFilm(params || {}));
    ipcMain.handle('map:ensure-playwright', (_event, params) => handlers.ensurePlaywright(params || {}));
    ipcMain.handle('map:stills', (_event, params) => handlers.stills(params || {}));
    ipcMain.handle('map:render', () => handlers.render());
    ipcMain.handle('map:open-output', (_event, outPath) => handlers.openOutput(outPath));
    ipcMain.handle('map:cancel', () => handlers.cancel());
}

module.exports = {
    register,
    createHandlers,
    mapStorePaths,
    ensurePlaywright,
    cancelTasks,
    resolveNodeBinary,
};
