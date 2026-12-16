/**
 * Localhost bridge for the Next studio: vork + Blender + v2 + map-explainer + Finn.
 * Binds 127.0.0.1 only. Does not replace Electron's encrypted RunPod store.
 */
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { createHandlers, vorkPaths } = require('../electron/lib/vorkProvider');
const { createHandlers: createV2Handlers } = require('../electron/lib/v2Provider');
const { createHandlers: createMapHandlers } = require('../electron/lib/mapProvider');
const { createHandlers: createFinnHandlers } = require('../electron/lib/finnProvider');
const { createHandlers: createBlenderHandlers } = require('../electron/lib/blenderProvider');

const PORT = Number(process.env.VORK_BRIDGE_PORT || 3011);
const STUDIO_ORIGINS = new Set([
    'http://localhost:3010',
    'http://127.0.0.1:3010',
]);

function userDataPath() {
    if (process.platform === 'win32' && process.env.APPDATA) {
        return path.join(process.env.APPDATA, 'Open Generative AI');
    }
    if (process.platform === 'darwin') {
        return path.join(os.homedir(), 'Library', 'Application Support', 'Open Generative AI');
    }
    return path.join(os.homedir(), '.config', 'Open Generative AI');
}

function bridgeSafeStorage(secretPath) {
    function secret() {
        if (!fs.existsSync(secretPath)) {
            fs.mkdirSync(path.dirname(secretPath), { recursive: true });
            fs.writeFileSync(secretPath, crypto.randomBytes(32), { mode: 0o600 });
        }
        const key = fs.readFileSync(secretPath);
        if (key.length !== 32) throw new Error('bridge key is invalid');
        return key;
    }
    return {
        isEncryptionAvailable: () => true,
        encryptString(value) {
            const iv = crypto.randomBytes(12);
            const cipher = crypto.createCipheriv('aes-256-gcm', secret(), iv);
            const enc = Buffer.concat([cipher.update(String(value), 'utf8'), cipher.final()]);
            return Buffer.concat([iv, cipher.getAuthTag(), enc]);
        },
        decryptString(buffer) {
            const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
            const iv = buf.subarray(0, 12);
            const tag = buf.subarray(12, 28);
            const data = buf.subarray(28);
            const decipher = crypto.createDecipheriv('aes-256-gcm', secret(), iv);
            decipher.setAuthTag(tag);
            return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
        },
    };
}

function openExternal(url) {
    const child = process.platform === 'win32'
        ? spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true })
        : spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { detached: true, stdio: 'ignore' });
    child.unref();
}

function openPath(target) {
    openExternal(target);
    return '';
}

const dataRoot = userDataPath();
const store = vorkPaths(dataRoot);
let latestProgress = { engine: 'vork', status: 'idle' };
const bridgeStorage = bridgeSafeStorage(path.join(store.dataDir, 'bridge.key'));
const handlers = createHandlers({
    userDataPath: dataRoot,
    safeStorage: bridgeStorage,
    openPath,
    openExternal,
    onProgress: (data) => {
        latestProgress = data && typeof data === 'object' ? data : { engine: 'vork', status: 'idle' };
    },
});
const blenderHandlers = createBlenderHandlers({
    userDataPath: dataRoot,
    safeStorage: bridgeStorage,
    openExternal,
    onProgress: (data) => {
        latestProgress = data && typeof data === 'object' ? data : { engine: 'blender', status: 'idle' };
    },
});
const v2Handlers = createV2Handlers({
    userDataPath: dataRoot,
    openExternal,
    onProgress: (data) => {
        latestProgress = data && typeof data === 'object' ? data : { engine: 'v2', status: 'idle' };
    },
});
const mapHandlers = createMapHandlers({
    userDataPath: dataRoot,
    openPath,
    onProgress: (data) => {
        latestProgress = data && typeof data === 'object' ? data : { engine: 'map', status: 'idle' };
    },
});
const finnHandlers = createFinnHandlers({
    userDataPath: dataRoot,
    openPath,
    onProgress: (data) => {
        latestProgress = data && typeof data === 'object' ? data : { engine: 'finn', status: 'idle' };
    },
});

function isLoopback(req) {
    const addr = req.socket.remoteAddress || '';
    return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';
}

function readBody(req, limit = 80 * 1024 * 1024) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;
        req.on('data', (chunk) => {
            size += chunk.length;
            if (size > limit) {
                reject(new Error('upload is too large'));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => resolve(Buffer.concat(chunks)));
        req.on('error', reject);
    });
}

function send(res, status, payload) {
    const body = Buffer.from(JSON.stringify(payload));
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': body.length,
        'Cache-Control': 'no-store',
    });
    res.end(body);
}

const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin;
    if (origin && STUDIO_ORIGINS.has(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Filename');
        res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }
    if (!isLoopback(req)) {
        send(res, 403, { error: 'local studio bridge accepts localhost only' });
        return;
    }

    const url = new URL(req.url || '/', 'http://127.0.0.1');
    try {
        if (req.method === 'GET' && url.pathname === '/v1/health') {
            send(res, 200, { ok: true });
            return;
        }
        if (req.method === 'GET' && url.pathname === '/v1/progress') {
            send(res, 200, latestProgress);
            return;
        }
        if (req.method === 'GET' && url.pathname === '/v1/status') {
            send(res, 200, await handlers.getStatus());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/binary') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, await handlers.setBinaryPath(body.binaryPath));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/probe') {
            send(res, 200, await handlers.probe());
            return;
        }
        if (req.method === 'GET' && url.pathname === '/v1/scene') {
            send(res, 200, await handlers.getScene());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/scene') {
            const scene = JSON.parse((await readBody(req)).toString('utf8') || '{}');
            send(res, 200, await handlers.writeScene(scene));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/setup') {
            send(res, 200, await handlers.setup());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/import') {
            const type = String(req.headers['content-type'] || '');
            if (type.includes('application/json')) {
                const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
                send(res, 200, await handlers.importGltf(body));
                return;
            }
            const rawName = String(req.headers['x-filename'] || 'model.glb');
            const filename = path.basename(rawName);
            if (!/\.glb$/i.test(filename)) throw new Error('only .glb files can be imported');
            const bytes = await readBody(req);
            const tmpDir = path.join(store.dataDir, 'tmp');
            fs.mkdirSync(tmpDir, { recursive: true });
            const tmpFile = path.join(tmpDir, `${Date.now()}-${filename}`);
            fs.writeFileSync(tmpFile, bytes);
            try {
                send(res, 200, await handlers.importGltf({ sourcePath: tmpFile }));
            } finally {
                fs.rmSync(tmpFile, { force: true });
            }
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/render') {
            const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
            send(res, 200, await handlers.render(body));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/open-output') {
            const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
            send(res, 200, { ok: true, result: await handlers.openOutput(body.outPath) });
            return;
        }
        if (req.method === 'GET' && url.pathname === '/v1/runpod/status') {
            send(res, 200, await handlers.runpodStatus());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/runpod/key') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, await handlers.setRunpodKey(body.apiKey));
            return;
        }
        if (req.method === 'GET' && url.pathname === '/v1/runpod/quote') {
            send(res, 200, await handlers.runpodQuote());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/runpod/render') {
            const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
            send(res, 200, await handlers.runpodRender(body));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/runpod/billing') {
            await handlers.openBilling();
            send(res, 200, { ok: true });
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/cancel') {
            send(res, 200, await handlers.cancel());
            return;
        }

        if (req.method === 'GET' && url.pathname === '/v1/blender/status') {
            send(res, 200, await blenderHandlers.getStatus());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/blender/binary') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, await blenderHandlers.setBinaryPath(body.binaryPath));
            return;
        }
        if (req.method === 'GET' && url.pathname === '/v1/blender/settings') {
            send(res, 200, await blenderHandlers.getSettings());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/blender/settings') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, await blenderHandlers.setSettings(body));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/blender/probe') {
            send(res, 200, await blenderHandlers.probe());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/blender/build') {
            const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
            send(res, 200, await blenderHandlers.build(body));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/blender/render') {
            const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
            send(res, 200, await blenderHandlers.render(body));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/blender/episode') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, await blenderHandlers.newEpisode(body));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/blender/ecom-build') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, await blenderHandlers.ecomBuild(body));
            return;
        }
        if (req.method === 'GET' && url.pathname === '/v1/blender/runpod/status') {
            send(res, 200, await blenderHandlers.runpodStatus());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/blender/runpod/key') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, await blenderHandlers.setRunpodKey(body.apiKey));
            return;
        }
        if (req.method === 'GET' && url.pathname === '/v1/blender/runpod/quote') {
            send(res, 200, await blenderHandlers.runpodQuote());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/blender/runpod/billing') {
            await blenderHandlers.openBilling();
            send(res, 200, { ok: true });
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/blender/cancel') {
            send(res, 200, await blenderHandlers.cancel());
            return;
        }

        if (req.method === 'GET' && url.pathname === '/v1/v2/status') {
            send(res, 200, await v2Handlers.getStatus());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/v2/binary') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, await v2Handlers.setBinaryPath(body.binaryPath));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/v2/project') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, await v2Handlers.setProjectPath(body.projectPath));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/v2/probe') {
            send(res, 200, await v2Handlers.probe());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/v2/init') {
            send(res, 200, await v2Handlers.init());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/v2/log') {
            send(res, 200, await v2Handlers.log());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/v2/save') {
            const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
            send(res, 200, await v2Handlers.save(body));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/v2/restore') {
            const body = JSON.parse((await readBody(req, 1024 * 16)).toString('utf8') || '{}');
            send(res, 200, await v2Handlers.restore(body.version));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/v2/import') {
            const body = JSON.parse((await readBody(req)).toString('utf8') || '{}');
            send(res, 200, await v2Handlers.importFiles(body));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/v2/diff') {
            send(res, 200, await v2Handlers.diff());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/v2/push') {
            send(res, 200, await v2Handlers.push());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/v2/cancel') {
            send(res, 200, await v2Handlers.cancel());
            return;
        }

        if (req.method === 'GET' && url.pathname === '/v1/map/status') {
            send(res, 200, await mapHandlers.getStatus());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/map/project') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, await mapHandlers.newProject(body));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/map/set-project') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, await mapHandlers.setProject(body));
            return;
        }
        if (req.method === 'GET' && url.pathname === '/v1/map/film') {
            send(res, 200, await mapHandlers.getFilm());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/map/film') {
            const body = JSON.parse((await readBody(req, 2 * 1024 * 1024)).toString('utf8') || '{}');
            send(res, 200, await mapHandlers.writeFilm(body));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/map/playwright') {
            const body = JSON.parse((await readBody(req, 1024 * 16)).toString('utf8') || '{}');
            send(res, 200, await mapHandlers.ensurePlaywright(body));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/map/stills') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, await mapHandlers.stills(body));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/map/render') {
            send(res, 200, await mapHandlers.render());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/map/open-output') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, { ok: true, result: await mapHandlers.openOutput(body.outPath) });
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/map/cancel') {
            send(res, 200, await mapHandlers.cancel());
            return;
        }

        if (req.method === 'GET' && url.pathname === '/v1/finn/status') {
            send(res, 200, await finnHandlers.getStatus());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/finn/project') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, await finnHandlers.newProject(body));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/finn/set-project') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, await finnHandlers.setProject(body));
            return;
        }
        if (req.method === 'GET' && url.pathname === '/v1/finn/episode') {
            send(res, 200, await finnHandlers.getEpisode());
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/finn/episode') {
            const body = JSON.parse((await readBody(req, 2 * 1024 * 1024)).toString('utf8') || '{}');
            send(res, 200, await finnHandlers.writeEpisode(body));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/finn/deps') {
            const body = JSON.parse((await readBody(req, 1024 * 16)).toString('utf8') || '{}');
            send(res, 200, await finnHandlers.ensureDeps(body));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/finn/frames') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, await finnHandlers.frames(body));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/finn/proof') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, await finnHandlers.proof(body));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/finn/render') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, await finnHandlers.render(body));
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/finn/open-output') {
            const body = JSON.parse((await readBody(req, 1024 * 64)).toString('utf8') || '{}');
            send(res, 200, { ok: true, result: await finnHandlers.openOutput(body.outPath) });
            return;
        }
        if (req.method === 'POST' && url.pathname === '/v1/finn/cancel') {
            send(res, 200, await finnHandlers.cancel());
            return;
        }

        send(res, 404, { error: 'not found' });
    } catch (err) {
        send(res, 500, { error: err && err.message ? err.message : String(err) });
    }
});

server.listen(PORT, '127.0.0.1', () => {
    console.log(`Vork bridge listening on http://127.0.0.1:${PORT}`);
});
