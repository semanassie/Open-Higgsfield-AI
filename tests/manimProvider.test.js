const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { EventEmitter } = require('events');

const {
    stubProps,
    normalizeProps,
    buildScriptSource,
    discoverBinary,
    missingBinaryMessage,
    validateProps,
} = require('../electron/lib/manimScene');
const { createHandlers, manimPaths } = require('../electron/lib/manimProvider');

function makeFakeChild({ code = 0, writeFile } = {}) {
    const child = new EventEmitter();
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    child.pid = 77;
    child.kill = () => {};
    setImmediate(() => {
        if (typeof writeFile === 'function') writeFile();
        child.emit('close', code);
    });
    return child;
}

test('normalizeProps clamps shapes and colors', () => {
    const props = normalizeProps({
        title: ' Hello ',
        shapes: [{ kind: 'hexagon', color: 'purple', label: 'long-label-name' }],
    });
    assert.equal(props.title, 'Hello');
    assert.equal(props.shapes.length, 2);
    assert.equal(props.shapes[0].kind, 'circle');
    assert.equal(props.shapes[0].label.length <= 12, true);
});

test('buildScriptSource emits a fixed OpenExplainer scene', () => {
    const src = buildScriptSource(stubProps());
    assert.match(src, /class OpenExplainer\(Scene\):/);
    assert.match(src, /from manim import \*/);
    assert.match(src, /Circle\(\)\.set_color\(BLUE\)/);
});

test('discoverBinary prefers saved path then PATH', () => {
    const saved = path.join('/opt', 'manim');
    const found = discoverBinary({
        platform: 'linux',
        env: { PATH: '/usr/bin' },
        savedPath: saved,
        existsSync: (candidate) => candidate === saved,
    });
    assert.equal(found, saved);
    assert.match(missingBinaryMessage(), /MANIM_PATH/);
});

test('render with injected spawn copies the produced mp4', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'manim-render-'));
    const paths = manimPaths(tmp);
    const binary = path.join(tmp, 'manim-bin');
    fs.writeFileSync(binary, '#!/bin/sh\n');
    fs.mkdirSync(paths.root, { recursive: true });

    const handlers = createHandlers({
        userDataPath: tmp,
        spawnSyncImpl: () => ({ status: 0, stdout: 'Manim 0.18\n', stderr: '' }),
        spawnImpl: () => makeFakeChild({
            writeFile: () => {
                const media = path.join(paths.mediaRoot, 'videos', 'scene', '1080p60');
                fs.mkdirSync(media, { recursive: true });
                fs.writeFileSync(path.join(media, 'OpenExplainer.mp4'), 'fake');
            },
        }),
    });

    handlers.setBinaryPath(binary);
    const status = handlers.getStatus();
    assert.equal(status.found, true);

    const result = await handlers.render({
        props: validateProps({
            title: 'Test',
            shapes: [
                { kind: 'circle', color: 'BLUE', label: 'A' },
                { kind: 'square', color: 'GREEN', label: 'B' },
            ],
            endText: 'Bye',
        }),
    });
    assert.equal(result.ok, true);
    assert.equal(result.kind, 'video');
    assert.equal(fs.existsSync(result.outPath), true);
    fs.rmSync(tmp, { recursive: true, force: true });
});
