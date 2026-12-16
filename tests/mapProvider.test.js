const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { EventEmitter } = require('events');

const {
    assertInside,
    copyTemplate,
    defaultTemplateRoot,
    filmPath,
    parseStillTimes,
    planNodeArgs,
    playwrightReady,
    sanitizeProjectId,
} = require('../electron/lib/mapPaths');
const { createHandlers } = require('../electron/lib/mapProvider');

const REPO_ROOT = path.resolve(__dirname, '..');
const TEMPLATE = defaultTemplateRoot(REPO_ROOT);

test('sanitizeProjectId strips unsafe characters', () => {
    assert.equal(sanitizeProjectId('My Map!'), 'MyMap');
    assert.equal(sanitizeProjectId('../etc'), 'etc');
    assert.match(sanitizeProjectId(''), /^map-\d+$/);
});

test('parseStillTimes defaults and parses lists', () => {
    assert.deepEqual(parseStillTimes(undefined), [2, 10, 17, 23, 28]);
    assert.deepEqual(parseStillTimes('1, 4, 8'), [1, 4, 8]);
    assert.deepEqual(parseStillTimes([3, 9]), [3, 9]);
});

test('planNodeArgs builds stills and full render argv', () => {
    const script = path.join('/tmp', 'render.cjs');
    assert.deepEqual(planNodeArgs({ renderScript: script, mode: 'full' }), [script]);
    assert.deepEqual(
        planNodeArgs({ renderScript: script, mode: 'stills', stills: [1, 5] }),
        [script, '--stills', '1,5'],
    );
});

test('assertInside blocks path escape', () => {
    const root = path.join('/tmp', 'proj');
    assert.equal(
        assertInside(root, path.join(root, 'film.js')),
        path.resolve(root, 'film.js'),
    );
    assert.throws(() => assertInside(root, path.join('/tmp', 'other', 'film.js')), /escapes/);
});

test('copyTemplate copies film.js and skips out/node_modules', () => {
    assert.ok(fs.existsSync(TEMPLATE), 'vendored template must exist');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'map-copy-'));
    const dest = path.join(tmp, 'project');
    try {
        const copied = copyTemplate({ templateRoot: TEMPLATE, projectPath: dest });
        assert.ok(fs.existsSync(copied.filmPath));
        assert.ok(fs.existsSync(copied.renderScript));
        assert.ok(fs.existsSync(path.join(dest, 'engine.js')));
        assert.ok(fs.existsSync(path.join(dest, 'assets', 'earth.jpg')));
        assert.equal(fs.existsSync(path.join(dest, 'node_modules')), false);
        assert.equal(playwrightReady(dest), false);
    } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
    }
});

test('createHandlers newProject + writeFilm stay inside project', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'map-provider-'));
    try {
        const handlers = createHandlers({
            userDataPath: tmp,
            templateRoot: TEMPLATE,
            spawnImpl: () => {
                throw new Error('spawn should not run in this test');
            },
        });
        const created = handlers.newProject({ projectId: 'demo1' });
        assert.equal(created.ok, true);
        assert.ok(fs.existsSync(created.filmPath));
        const status = handlers.getStatus();
        assert.equal(status.projectId, 'demo1');
        assert.equal(status.hasFilm, true);
        assert.equal(status.templateFound, true);

        const film = handlers.getFilm();
        assert.match(film.content, /window\.FILM/);

        const next = `${film.content}\n// edited\n`;
        const written = handlers.writeFilm({ content: next });
        assert.equal(written.ok, true);
        assert.equal(fs.readFileSync(filmPath(created.projectPath), 'utf8'), next);

        assert.throws(
            () => handlers.writeFilm({ content: '' }),
            /required/,
        );
    } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
    }
});

test('createHandlers stills spawns node render.cjs without a shell', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'map-stills-'));
    const calls = [];
    try {
        const handlers = createHandlers({
            userDataPath: tmp,
            templateRoot: TEMPLATE,
            spawnImpl: (cmd, args, opts) => {
                calls.push({ cmd, args, opts });
                const child = new EventEmitter();
                child.stdout = new EventEmitter();
                child.stderr = new EventEmitter();
                child.kill = () => {};
                queueMicrotask(() => {
                    if (args.includes('--stills')) {
                        const projectPath = handlers.getStatus().projectPath;
                        fs.mkdirSync(path.join(projectPath, 'out'), { recursive: true });
                        fs.writeFileSync(path.join(projectPath, 'out', 'sheet.jpg'), Buffer.from([0xff, 0xd8, 0xff]));
                    }
                    child.emit('close', 0);
                });
                return child;
            },
        });
        handlers.newProject({ projectId: 'stills1' });
        // Pretend playwright is already installed so ensurePlaywright skips npm/npx.
        const projectPath = handlers.getStatus().projectPath;
        fs.mkdirSync(path.join(projectPath, 'node_modules', 'playwright'), { recursive: true });

        const result = await handlers.stills({ times: [1, 4] });
        assert.equal(result.ok, true);
        assert.deepEqual(result.times, [1, 4]);
        assert.match(result.sheetUrl, /^data:image\/jpeg;base64,/);
        assert.equal(calls.length, 1);
        assert.equal(calls[0].opts.shell, false);
        assert.equal(calls[0].opts.cwd, projectPath);
        assert.equal(path.basename(calls[0].args[0]), 'render.cjs');
        assert.deepEqual(calls[0].args.slice(1), ['--stills', '1,4']);
    } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
    }
});
