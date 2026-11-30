// Desktop-only v2 bridge. Electron launches the official CLI (natively on
// macOS/Linux, or via WSL on Windows when installed there).
// Version control for video projects: init / save / log / diff / restore / push.
// Shell is always disabled. The binary is never vendored.

const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { resolveLocalAiPaths } = require('./localInferencePaths');
const {
    buildExecInvocation,
    discoverBinary,
    isVersionTag,
    missingBinaryMessage,
    parseWslSpec,
} = require('./v2Paths');

let activeChild = null;
let activeDiffChild = null;

function v2StorePaths(userDataPath, env = process.env) {
    const { dataDir } = resolveLocalAiPaths({ userDataPath, env });
    const root = path.join(dataDir, 'v2');
    return {
        dataDir,
        root,
        configPath: path.join(dataDir, 'v2.json'),
        defaultProject: path.join(root, 'projects', 'default'),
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

function discoverWslBinary({ platform = process.platform, spawnSyncImpl = spawnSync } = {}) {
    if (platform !== 'win32') return '';
    try {
        const res = spawnSyncImpl(
            'wsl.exe',
            ['--', 'bash', '-lc', 'command -v v2 || ([ -x "$HOME/.local/bin/v2" ] && echo "$HOME/.local/bin/v2")'],
            { shell: false, encoding: 'utf8', timeout: 25000, windowsHide: true },
        );
        if (!res || res.status !== 0) return '';
        const bin = String(res.stdout || '').trim().split(/\r?\n/).pop().trim();
        if (!bin || !bin.startsWith('/')) return '';
        return `wsl::${bin}`;
    } catch {
        return '';
    }
}

function resolveBinary(store, env = process.env, { wslLookup = discoverWslBinary } = {}) {
    const savedPath = readConfig(store.configPath).binaryPath || '';
    const native = discoverBinary({
        platform: process.platform,
        env,
        homedir: os.homedir(),
        savedPath,
        existsSync: (candidate) => fs.existsSync(candidate),
    });
    if (native) return native;
    if (typeof wslLookup === 'function') {
        return wslLookup({ platform: process.platform }) || '';
    }
    return '';
}

function resolveProject(store) {
    const saved = readConfig(store.configPath).projectPath || '';
    if (typeof saved === 'string' && saved.trim()) {
        return path.resolve(saved.trim());
    }
    return store.defaultProject;
}

function projectInitialized(projectPath) {
    return fs.existsSync(path.join(projectPath, '.v2'));
}

function requireBinary(binaryPath, store, lookup) {
    const binary = binaryPath || (typeof lookup === 'function' ? lookup() : resolveBinary(store));
    if (!binary) throw new Error(missingBinaryMessage({ platform: process.platform }));
    return binary;
}

function requireProject(store) {
    const projectPath = resolveProject(store);
    if (!projectPath) throw new Error('Choose a project folder first');
    return projectPath;
}

function probeBinary(binaryPath, spawnImpl = spawn) {
    return new Promise((resolve) => {
        let settled = false;
        const finish = (result) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve(result);
        };
        const exec = buildExecInvocation({ binary: binaryPath, args: ['--version'] });
        let child;
        try {
            child = spawnImpl(exec.command, exec.args, { shell: false, windowsHide: true });
        } catch (err) {
            finish({ ok: false, binaryPath, error: err.message });
            return;
        }
        let output = '';
        const timer = setTimeout(() => {
            child.kill('SIGTERM');
            finish({ ok: false, binaryPath, error: 'v2 --version timed out' });
        }, 20000);
        child.stdout?.on('data', (chunk) => { output += chunk.toString(); });
        child.stderr?.on('data', (chunk) => { output += chunk.toString(); });
        child.on('error', (err) => finish({ ok: false, binaryPath, error: err.message }));
        child.on('close', (code) => {
            const version = output.trim();
            if (code === 0) finish({ ok: true, binaryPath, version, runtime: exec.isWsl ? 'wsl' : 'native' });
            else finish({ ok: false, binaryPath, error: version || `v2 exited ${code}` });
        });
    });
}

function spawnV2({
    binary,
    args,
    cwd,
    spawnImpl = spawn,
    onProgress,
    task,
    detach = false,
}) {
    if (!detach && activeChild) throw new Error('A v2 task is already running');
    const exec = buildExecInvocation({ binary, args, cwd });
    return new Promise((resolve, reject) => {
        let settled = false;
        const startedAt = Date.now();
        const send = (extra = {}) => {
            onProgress?.({
                engine: 'v2',
                task,
                status: task,
                progress: 0,
                elapsedMs: Date.now() - startedAt,
                ...extra,
            });
        };
        send({ status: 'starting' });
        const heartbeat = detach ? null : setInterval(() => send(), 5000);
        let child;
        try {
            child = spawnImpl(exec.command, exec.args, {
                shell: false,
                cwd: exec.cwd,
                detached: detach,
                stdio: detach ? 'ignore' : undefined,
                windowsHide: true,
                env: { ...process.env },
            });
        } catch (err) {
            if (heartbeat) clearInterval(heartbeat);
            reject(err);
            return;
        }
        if (detach) {
            child.unref();
            activeDiffChild = child;
            if (heartbeat) clearInterval(heartbeat);
            onProgress?.({ engine: 'v2', task, status: 'done', progress: 1 });
            resolve({ ok: true, detached: true, pid: child.pid });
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
            if (heartbeat) clearInterval(heartbeat);
            if (activeChild === child) activeChild = null;
            fn(value);
        };
        child.on('error', (err) => finish(reject, err));
        child.on('close', (code) => {
            if (code !== 0) {
                const tail = output.trim().split('\n').slice(-30).join('\n');
                finish(reject, new Error(tail || `v2 exited ${code ?? 'signal'}`));
                return;
            }
            finish(resolve, { output: output.trim() });
        });
    });
}

function stopDiffChild() {
    if (!activeDiffChild) return;
    const target = activeDiffChild;
    activeDiffChild = null;
    try {
        if (process.platform === 'win32') {
            spawn('taskkill', ['/pid', String(target.pid), '/T', '/F'], {
                shell: false,
                stdio: 'ignore',
                windowsHide: true,
            });
        } else {
            process.kill(-target.pid, 'SIGTERM');
        }
    } catch {
        try { target.kill('SIGTERM'); } catch { /* ignore */ }
    }
}

function spawnDiffServer({
    binary,
    cwd,
    spawnImpl = spawn,
    openExternal,
    onProgress,
}) {
    stopDiffChild();
    const exec = buildExecInvocation({ binary, args: ['diff', '--no-open'], cwd });
    return new Promise((resolve, reject) => {
        let settled = false;
        let output = '';
        let child;
        try {
            child = spawnImpl(exec.command, exec.args, {
                shell: false,
                cwd: exec.cwd,
                windowsHide: true,
                env: { ...process.env },
            });
        } catch (err) {
            reject(err);
            return;
        }
        activeDiffChild = child;
        const finish = (fn, value) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            fn(value);
        };
        const timer = setTimeout(() => {
            stopDiffChild();
            finish(reject, new Error(output.trim() || 'v2 diff timed out waiting for server URL'));
        }, 15000);

        const onChunk = (chunk) => {
            output += chunk.toString();
            const match = /https?:\/\/(?:127\.0\.0\.1|localhost):\d+\S*/i.exec(output);
            if (match && !settled) {
                const url = match[0];
                if (typeof openExternal === 'function') {
                    Promise.resolve(openExternal(url)).catch(() => {});
                }
                onProgress?.({ engine: 'v2', task: 'diff', status: 'done', progress: 1 });
                finish(resolve, { ok: true, url, pid: child.pid, output: `v2 diff running at ${url}` });
            }
        };
        child.stdout?.on('data', onChunk);
        child.stderr?.on('data', onChunk);
        child.on('error', (err) => {
            if (activeDiffChild === child) activeDiffChild = null;
            finish(reject, err);
        });
        child.on('close', (code) => {
            if (activeDiffChild === child) activeDiffChild = null;
            if (!settled) {
                finish(reject, new Error(output.trim() || `v2 diff exited ${code ?? 'signal'}`));
            }
        });
    });
}

function buildSaveArgs(params = {}) {
    const message = typeof params.message === 'string' ? params.message.trim() : '';
    if (!message) throw new Error('save needs -m "<one-line title>"');
    const prompts = Array.isArray(params.prompts) ? params.prompts : [];
    const changes = Array.isArray(params.changes) ? params.changes : [];
    if (!prompts.length) {
        throw new Error('save needs at least one --prompt (the user message for this version)');
    }
    if (!changes.length) {
        throw new Error('save needs at least one --change');
    }
    const args = ['save', '-m', message];
    for (const prompt of prompts) {
        if (typeof prompt !== 'string' || !prompt.trim()) {
            throw new Error('each --prompt must be a non-empty string');
        }
        args.push('--prompt', prompt.trim());
    }
    for (const change of changes) {
        if (typeof change !== 'string' || !change.trim()) {
            throw new Error('each --change must be a non-empty string');
        }
        args.push('--change', change.trim());
    }
    if (typeof params.model === 'string' && params.model.trim()) {
        args.push('--model', params.model.trim());
    }
    if (Array.isArray(params.resolves)) {
        for (const id of params.resolves) {
            if (typeof id === 'string' && id.trim()) args.push('--resolves', id.trim());
        }
    }
    return args;
}

function cancelTasks() {
    if (activeChild) {
        activeChild.kill('SIGTERM');
        activeChild = null;
    }
    stopDiffChild();
    return { ok: true };
}

/**
 * Shared v2 actions for Electron IPC and the localhost bridge.
 * @param {{
 *   userDataPath: string,
 *   openExternal?: (url: string) => Promise<void>|void,
 *   onProgress?: (data: object) => void,
 *   pickProject?: () => Promise<string|null>,
 *   pickImportFiles?: () => Promise<string[]>,
 *   wslLookup?: (opts: { platform: string }) => string,
 * }} options
 */
function createHandlers(options) {
    const store = () => v2StorePaths(options.userDataPath);
    const sendProgress = (data) => options.onProgress?.(data);
    const wslLookup = options.wslLookup !== undefined ? options.wslLookup : discoverWslBinary;
    let cachedWsl = null;

    const lookupBinary = () => {
        const paths = store();
        const found = resolveBinary(paths, process.env, {
            wslLookup: wslLookup
                ? (opts) => {
                    if (!cachedWsl) {
                        const hit = wslLookup(opts) || '';
                        if (hit) cachedWsl = hit;
                    }
                    return cachedWsl || '';
                }
                : null,
        });
        return found;
    };

    const handlers = {
        getStatus() {
            const paths = store();
            const binaryPath = lookupBinary();
            const projectPath = resolveProject(paths);
            const isWsl = Boolean(parseWslSpec(binaryPath));
            return {
                found: Boolean(binaryPath),
                binaryPath: binaryPath || '',
                runtime: isWsl ? 'wsl' : (binaryPath ? 'native' : 'none'),
                projectPath,
                initialized: projectInitialized(projectPath),
                platform: process.platform,
                windowsUnsupportedNote: process.platform === 'win32' && !binaryPath
                    ? 'Official v2 releases target macOS/Linux. On Windows, install v2 inside WSL or set V2_BIN.'
                    : '',
            };
        },

        setBinaryPath(binaryPath) {
            const candidate = typeof binaryPath === 'string' ? binaryPath.trim() : '';
            if (!candidate) {
                throw new Error('v2 binary was not found at that path');
            }
            const isWsl = Boolean(parseWslSpec(candidate));
            if (!isWsl && !fs.existsSync(candidate)) {
                throw new Error('v2 binary was not found at that path');
            }
            const resolved = isWsl ? candidate : path.resolve(candidate);
            const paths = store();
            writeConfig(paths.configPath, { ...readConfig(paths.configPath), binaryPath: resolved });
            cachedWsl = null;
            return { ok: true, binaryPath: resolved, runtime: isWsl ? 'wsl' : 'native' };
        },

        setProjectPath(projectPath) {
            const candidate = typeof projectPath === 'string' ? projectPath.trim() : '';
            if (!candidate) throw new Error('project path is required');
            const resolved = path.resolve(candidate);
            if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) {
                throw new Error('project folder was not found');
            }
            const paths = store();
            writeConfig(paths.configPath, { ...readConfig(paths.configPath), projectPath: resolved });
            return {
                ok: true,
                projectPath: resolved,
                initialized: projectInitialized(resolved),
            };
        },

        async pickProject() {
            if (typeof options.pickProject !== 'function') {
                throw new Error('Choose a project folder');
            }
            const picked = await options.pickProject();
            if (!picked) return { ok: false, cancelled: true };
            return handlers.setProjectPath(picked);
        },

        probe() {
            const binaryPath = lookupBinary();
            if (!binaryPath) {
                return {
                    ok: false,
                    binaryPath: '',
                    error: missingBinaryMessage({ platform: process.platform }),
                };
            }
            return probeBinary(binaryPath);
        },

        async init() {
            const paths = store();
            const binary = requireBinary(null, paths, lookupBinary);
            const projectPath = requireProject(paths);
            fs.mkdirSync(projectPath, { recursive: true });
            const result = await spawnV2({
                binary,
                args: ['init'],
                cwd: projectPath,
                onProgress: sendProgress,
                task: 'init',
            });
            sendProgress({ engine: 'v2', task: 'init', status: 'done', progress: 1 });
            return {
                ok: true,
                projectPath,
                initialized: projectInitialized(projectPath),
                output: result.output,
            };
        },

        async log() {
            const paths = store();
            const binary = requireBinary(null, paths, lookupBinary);
            const projectPath = requireProject(paths);
            if (!projectInitialized(projectPath)) {
                throw new Error('Project is not a v2 project yet. Run init first.');
            }
            const result = await spawnV2({
                binary,
                args: ['log'],
                cwd: projectPath,
                onProgress: sendProgress,
                task: 'log',
            });
            sendProgress({ engine: 'v2', task: 'log', status: 'done', progress: 1 });
            return { ok: true, output: result.output || 'no versions yet' };
        },

        async save(params = {}) {
            const paths = store();
            const binary = requireBinary(null, paths, lookupBinary);
            const projectPath = requireProject(paths);
            if (!projectInitialized(projectPath)) {
                throw new Error('Project is not a v2 project yet. Run init first.');
            }
            const args = buildSaveArgs(params);
            const result = await spawnV2({
                binary,
                args,
                cwd: projectPath,
                onProgress: sendProgress,
                task: 'save',
            });
            sendProgress({ engine: 'v2', task: 'save', status: 'done', progress: 1 });
            return { ok: true, output: result.output };
        },

        async restore(version) {
            const tag = typeof version === 'string' ? version.trim() : '';
            if (!isVersionTag(tag)) throw new Error('restore needs a version like v3');
            const paths = store();
            const binary = requireBinary(null, paths, lookupBinary);
            const projectPath = requireProject(paths);
            if (!projectInitialized(projectPath)) {
                throw new Error('Project is not a v2 project yet. Run init first.');
            }
            const result = await spawnV2({
                binary,
                args: ['restore', tag],
                cwd: projectPath,
                onProgress: sendProgress,
                task: 'restore',
            });
            sendProgress({ engine: 'v2', task: 'restore', status: 'done', progress: 1 });
            return { ok: true, output: result.output, version: tag };
        },

        async importFiles(params = {}) {
            const paths = store();
            const binary = requireBinary(null, paths, lookupBinary);
            const projectPath = requireProject(paths);
            if (!projectInitialized(projectPath)) {
                throw new Error('Project is not a v2 project yet. Run init first.');
            }
            let files = Array.isArray(params.files) ? params.files.filter(Boolean) : [];
            if (!files.length && typeof options.pickImportFiles === 'function') {
                files = await options.pickImportFiles();
            }
            if (!files.length) return { ok: false, cancelled: true };
            for (const file of files) {
                if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
                    throw new Error(`import file was not found: ${file}`);
                }
            }
            const args = ['import', ...files.map((f) => path.resolve(f))];
            if (typeof params.as === 'string' && params.as.trim()) {
                args.push('--as', params.as.trim());
            }
            const result = await spawnV2({
                binary,
                args,
                cwd: projectPath,
                onProgress: sendProgress,
                task: 'import',
            });
            sendProgress({ engine: 'v2', task: 'import', status: 'done', progress: 1 });
            return { ok: true, output: result.output, files };
        },

        async diff() {
            const paths = store();
            const binary = requireBinary(null, paths, lookupBinary);
            const projectPath = requireProject(paths);
            if (!projectInitialized(projectPath)) {
                throw new Error('Project is not a v2 project yet. Run init first.');
            }
            if (typeof options.openExternal === 'function' || parseWslSpec(binary)) {
                return spawnDiffServer({
                    binary,
                    cwd: projectPath,
                    openExternal: options.openExternal,
                    onProgress: sendProgress,
                });
            }
            return spawnV2({
                binary,
                args: ['diff'],
                cwd: projectPath,
                onProgress: sendProgress,
                task: 'diff',
                detach: true,
            });
        },

        async push() {
            const paths = store();
            const binary = requireBinary(null, paths, lookupBinary);
            const projectPath = requireProject(paths);
            if (!projectInitialized(projectPath)) {
                throw new Error('Project is not a v2 project yet. Run init first.');
            }
            const result = await spawnV2({
                binary,
                args: ['push'],
                cwd: projectPath,
                onProgress: sendProgress,
                task: 'push',
            });
            sendProgress({ engine: 'v2', task: 'push', status: 'done', progress: 1 });
            return { ok: true, output: result.output };
        },

        cancel() {
            return cancelTasks();
        },
    };
    return handlers;
}

function register() {
    const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
    const handlers = createHandlers({
        userDataPath: app.getPath('userData'),
        openExternal: (url) => shell.openExternal(url),
        onProgress: (data) => {
            const win = BrowserWindow.getAllWindows()[0] || null;
            win?.webContents.send('local-ai:progress', data);
        },
        pickProject: async () => {
            const win = BrowserWindow.getAllWindows()[0] || null;
            const dialogOptions = {
                title: 'Choose v2 project folder',
                properties: ['openDirectory', 'createDirectory'],
            };
            const picked = win
                ? await dialog.showOpenDialog(win, dialogOptions)
                : await dialog.showOpenDialog(dialogOptions);
            if (picked.canceled || !picked.filePaths[0]) return null;
            return picked.filePaths[0];
        },
        pickImportFiles: async () => {
            const win = BrowserWindow.getAllWindows()[0] || null;
            const dialogOptions = {
                title: 'Import media into v2',
                properties: ['openFile', 'multiSelections'],
                filters: [
                    { name: 'Media', extensions: ['mp4', 'mov', 'webm', 'mkv', 'mp3', 'wav', 'm4a', 'aac', 'png', 'jpg', 'jpeg', 'webp', 'gif'] },
                    { name: 'All', extensions: ['*'] },
                ],
            };
            const picked = win
                ? await dialog.showOpenDialog(win, dialogOptions)
                : await dialog.showOpenDialog(dialogOptions);
            if (picked.canceled || !picked.filePaths.length) return [];
            return picked.filePaths;
        },
    });

    ipcMain.handle('v2:get-status', () => handlers.getStatus());
    ipcMain.handle('v2:set-binary-path', (_event, binaryPath) => handlers.setBinaryPath(binaryPath));
    ipcMain.handle('v2:set-project-path', (_event, projectPath) => handlers.setProjectPath(projectPath));
    ipcMain.handle('v2:pick-project', () => handlers.pickProject());
    ipcMain.handle('v2:probe', () => handlers.probe());
    ipcMain.handle('v2:init', () => handlers.init());
    ipcMain.handle('v2:log', () => handlers.log());
    ipcMain.handle('v2:save', (_event, params) => handlers.save(params));
    ipcMain.handle('v2:restore', (_event, version) => handlers.restore(version));
    ipcMain.handle('v2:import', (_event, params) => handlers.importFiles(params));
    ipcMain.handle('v2:diff', () => handlers.diff());
    ipcMain.handle('v2:push', () => handlers.push());
    ipcMain.handle('v2:cancel', () => handlers.cancel());
}

module.exports = {
    register,
    createHandlers,
    v2StorePaths,
    discoverWslBinary,
    resolveBinary,
    resolveProject,
    probeBinary,
    spawnDiffServer,
    buildSaveArgs,
    cancelTasks,
};
