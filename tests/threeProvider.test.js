const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { EventEmitter } = require('events');

const { createHandlers, threePaths } = require('../electron/lib/threeProvider');

function makeFakeChild({ code = 0, writeFile } = {}) {
    const child = new EventEmitter();
    child.stderr = new EventEmitter();
    child.pid = 9;
    setImmediate(() => {
        if (typeof writeFile === 'function') writeFile();
        child.emit('close', code);
    });
    return child;
}

test('saveRecording keeps webm when ffmpeg is missing', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'three-webm-'));
    const handlers = createHandlers({
        userDataPath: tmp,
        spawnSyncImpl: () => ({ status: 1, stdout: '', stderr: '' }),
    });
    const result = await handlers.saveRecording({
        base64: Buffer.from('webm-bytes').toString('base64'),
    });
    assert.equal(result.format, 'webm');
    assert.equal(result.converted, false);
    assert.equal(fs.existsSync(result.outPath), true);
    fs.rmSync(tmp, { recursive: true, force: true });
});

test('saveRecording converts to mp4 when ffmpeg is available', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'three-mp4-'));
    const handlers = createHandlers({
        userDataPath: tmp,
        spawnSyncImpl: () => ({ status: 0, stdout: 'ffmpeg version\n', stderr: '' }),
        spawnImpl: (_bin, args) => {
            const out = args[args.length - 1];
            return makeFakeChild({
                writeFile: () => {
                    fs.mkdirSync(path.dirname(out), { recursive: true });
                    fs.writeFileSync(out, 'mp4');
                },
            });
        },
    });
    const status = handlers.getStatus();
    assert.equal(status.ffmpegOk, true);
    assert.equal(threePaths(tmp).outDir.endsWith(`${path.sep}three${path.sep}out`) || threePaths(tmp).outDir.includes(`${path.sep}three${path.sep}out`), true);

    const result = await handlers.saveRecording({
        base64: Buffer.from('webm-bytes').toString('base64'),
    });
    assert.equal(result.format, 'mp4');
    assert.equal(result.converted, true);
    assert.equal(fs.existsSync(result.outPath), true);
    fs.rmSync(tmp, { recursive: true, force: true });
});
