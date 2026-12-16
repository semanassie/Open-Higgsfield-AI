// Desktop helper for Three.js canvas recordings: write webm, optionally ffmpeg → mp4.

const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { resolveLocalAiPaths } = require('./localInferencePaths');
const { toolOnPath } = require('./finnPaths');

function threePaths(userDataPath, env = process.env) {
    const { dataDir } = resolveLocalAiPaths({ userDataPath, env });
    const root = path.join(dataDir, 'three');
    return {
        dataDir,
        root,
        outDir: path.join(root, 'out'),
    };
}

function resolveFfmpegBinary(spawnSyncImpl = spawnSync) {
    if (typeof process.env.FFMPEG_PATH === 'string' && process.env.FFMPEG_PATH.trim()) {
        return process.env.FFMPEG_PATH.trim();
    }
    if (toolOnPath('ffmpeg', spawnSyncImpl)) return 'ffmpeg';
    return '';
}

function spawnFfmpeg({
    bin,
    args,
    spawnImpl = spawn,
}) {
    return new Promise((resolve, reject) => {
        let settled = false;
        let stderr = '';
        let child;
        try {
            child = spawnImpl(bin, args, {
                shell: false,
                windowsHide: true,
                env: { ...process.env },
            });
        } catch (err) {
            reject(err);
            return;
        }
        child.stderr?.on('data', (d) => { stderr += d.toString(); });
        child.on('error', (err) => {
            if (settled) return;
            settled = true;
            reject(err);
        });
        child.on('close', (code) => {
            if (settled) return;
            settled = true;
            if (code !== 0) {
                reject(new Error(stderr.trim() || `ffmpeg exited ${code}`));
                return;
            }
            resolve({ ok: true });
        });
    });
}

function decodePayload(params) {
    if (Buffer.isBuffer(params?.buffer)) return params.buffer;
    if (typeof params?.base64 === 'string' && params.base64.trim()) {
        const raw = params.base64.trim();
        const comma = raw.indexOf(',');
        const data = comma >= 0 ? raw.slice(comma + 1) : raw;
        return Buffer.from(data, 'base64');
    }
    throw new Error('Recording payload is required (base64 or buffer)');
}

/**
 * @param {{
 *   userDataPath: string,
 *   openPath?: (target: string) => Promise<string>|string,
 *   spawnImpl?: typeof spawn,
 *   spawnSyncImpl?: typeof spawnSync,
 * }} options
 */
function createHandlers(options) {
    const store = () => threePaths(options.userDataPath);
    const spawnImpl = options.spawnImpl || spawn;
    const spawnSyncImpl = options.spawnSyncImpl || spawnSync;

    return {
        getStatus() {
            const ffmpegPath = resolveFfmpegBinary(spawnSyncImpl);
            return {
                ready: true,
                ffmpegOk: Boolean(ffmpegPath),
                ffmpegPath: ffmpegPath || '',
                outDir: store().outDir,
                desktopOnly: false,
            };
        },

        async saveRecording(params = {}) {
            const paths = store();
            fs.mkdirSync(paths.outDir, { recursive: true });
            const stamp = Date.now();
            const webmPath = path.join(paths.outDir, `scene-${stamp}.webm`);
            const buffer = decodePayload(params);
            fs.writeFileSync(webmPath, buffer);

            const ffmpegPath = resolveFfmpegBinary(spawnSyncImpl);
            if (!ffmpegPath) {
                return {
                    ok: true,
                    kind: 'video',
                    format: 'webm',
                    converted: false,
                    outPath: webmPath,
                    fileUrl: pathToFileURL(webmPath).href,
                    message: 'Saved as webm (ffmpeg not found for mp4 conversion)',
                };
            }

            const mp4Path = path.join(paths.outDir, `scene-${stamp}.mp4`);
            await spawnFfmpeg({
                bin: ffmpegPath,
                args: [
                    '-y',
                    '-i', webmPath,
                    '-c:v', 'libx264',
                    '-pix_fmt', 'yuv420p',
                    '-movflags', '+faststart',
                    mp4Path,
                ],
                spawnImpl,
            });

            return {
                ok: true,
                kind: 'video',
                format: 'mp4',
                converted: true,
                outPath: mp4Path,
                webmPath,
                fileUrl: pathToFileURL(mp4Path).href,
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
    };
}

function register() {
    const { app, ipcMain, shell } = require('electron');
    const handlers = createHandlers({
        userDataPath: app.getPath('userData'),
        openPath: (target) => shell.openPath(target),
    });

    ipcMain.handle('three:get-status', () => handlers.getStatus());
    ipcMain.handle('three:save-recording', (_event, params) => handlers.saveRecording(params || {}));
    ipcMain.handle('three:open-output', (_event, outPath) => handlers.openOutput(outPath));
}

module.exports = {
    register,
    createHandlers,
    threePaths,
    resolveFfmpegBinary,
};
