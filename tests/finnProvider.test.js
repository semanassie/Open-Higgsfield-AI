const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { EventEmitter } = require('events');

const {
    assertInside,
    copyStudio,
    defaultStudioRoot,
    depsReady,
    parseFrameTimes,
    planRenderArgs,
    sanitizeProjectId,
} = require('../electron/lib/finnPaths');
const { createHandlers } = require('../electron/lib/finnProvider');

const REPO_ROOT = path.resolve(__dirname, '..');
const STUDIO = defaultStudioRoot(REPO_ROOT);

test('sanitizeProjectId strips unsafe characters', () => {
    assert.equal(sanitizeProjectId('My Finn!'), 'MyFinn');
    assert.equal(sanitizeProjectId('../etc'), 'etc');
    assert.match(sanitizeProjectId(''), /^finn-\d+$/);
});

test('parseFrameTimes defaults and parses lists', () => {
    assert.deepEqual(parseFrameTimes(undefined), [2.8, 7.2, 19.7, 27.5, 37.6, 46.7]);
    assert.deepEqual(parseFrameTimes('1, 4.5, 8'), [1, 4.5, 8]);
    assert.deepEqual(parseFrameTimes([3, 9]), [3, 9]);
});

test('planRenderArgs builds frames and proof argv', () => {
    const script = path.join('/tmp', 'render.cjs');
    assert.deepEqual(
        planRenderArgs({ renderScript: script, mode: 'frames', film: 'custom', times: [1, 2] }),
        [script, 'frames', 'custom', '1', '2'],
    );
    assert.deepEqual(
        planRenderArgs({ renderScript: script, mode: 'proof', film: 'desk', replace: true }),
        [script, 'proof', 'desk', '--replace'],
    );
    assert.throws(() => planRenderArgs({ renderScript: script, mode: 'frames', film: '../x' }), /Invalid film/);
});

test('assertInside blocks path escape', () => {
    const root = path.join('/tmp', 'finn-proj');
    assert.equal(
        assertInside(root, path.join(root, 'episode.js')),
        path.resolve(root, 'episode.js'),
    );
    assert.throws(() => assertInside(root, path.join('/tmp', 'other', 'episode.js')), /escapes/);
});

test('copyStudio copies episode.js and skips directories', () => {
    assert.ok(fs.existsSync(STUDIO), 'vendored kutzergast studio must exist');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'finn-copy-'));
    const dest = path.join(tmp, 'project');
    try {
        const copied = copyStudio({ studioRoot: STUDIO, projectPath: dest });
        assert.ok(fs.existsSync(copied.episodePath));
        assert.ok(fs.existsSync(copied.renderScript));
        assert.ok(fs.existsSync(path.join(dest, 'production.json')));
        assert.equal(fs.existsSync(path.join(dest, 'node_modules')), false);
        assert.equal(depsReady(dest), false);
    } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
    }
});

test('createHandlers newProject + writeEpisode stay inside project', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'finn-provider-'));
    try {
        const handlers = createHandlers({
            userDataPath: tmp,
            studioRoot: STUDIO,
            spawnImpl: () => {
                throw new Error('spawn should not run in this test');
            },
            spawnSyncImpl: () => ({ status: 1 }),
        });
        const created = handlers.newProject({ projectId: 'demo1' });
        assert.equal(created.ok, true);
        assert.ok(fs.existsSync(created.episodePath));
        const status = handlers.getStatus();
        assert.equal(status.projectId, 'demo1');
        assert.equal(status.hasEpisode, true);
        assert.equal(status.studioFound, true);

        const ep = handlers.getEpisode();
        assert.ok(ep.episode.length > 10);

        const next = `${ep.episode}\n// edited\n`;
        const written = handlers.writeEpisode({
            episode: next,
            production: ep.production || '{"duration":49,"beats":[],"effects":[]}',
        });
        assert.equal(written.ok, true);
        assert.equal(fs.readFileSync(created.episodePath, 'utf8'), next);

        assert.throws(() => handlers.writeEpisode({ episode: '' }), /required/);
    } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
    }
});

test('frames spawn uses shell false', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'finn-spawn-'));
    try {
        const calls = [];
        const handlers = createHandlers({
            userDataPath: tmp,
            studioRoot: STUDIO,
            spawnImpl: (bin, args, opts) => {
                calls.push({ bin, args, opts });
                const child = new EventEmitter();
                child.stdout = new EventEmitter();
                child.stderr = new EventEmitter();
                child.pid = 4242;
                process.nextTick(() => {
                    // First call may be npm ci — succeed both.
                    child.emit('close', 0);
                });
                return child;
            },
            spawnSyncImpl: () => ({ status: 0, stdout: 'ffmpeg' }),
        });
        const created = handlers.newProject({ projectId: 'spawn1' });
        fs.mkdirSync(path.join(created.projectPath, 'node_modules', 'puppeteer-core'), { recursive: true });
        await handlers.frames({ film: 'custom', times: '1,2' });
        assert.ok(calls.length >= 1);
        for (const call of calls) {
            assert.equal(call.opts.shell, false);
        }
        const renderCall = calls.find((c) => Array.isArray(c.args) && c.args.includes('frames'));
        assert.ok(renderCall, 'expected render.cjs frames spawn');
        assert.ok(renderCall.args.includes('custom'));
        assert.ok(renderCall.args.includes('1'));
    } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
    }
});
