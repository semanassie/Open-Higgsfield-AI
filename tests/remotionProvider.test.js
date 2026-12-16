const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { EventEmitter } = require('events');

const {
    stubProps,
    normalizeProps,
    validateProps,
    parsePropsResponse,
    planRenderArgs,
} = require('../electron/lib/remotionScene');
const {
    createHandlers,
    remotionPaths,
    copyTemplate,
    depsReady,
} = require('../electron/lib/remotionProvider');

function makeFakeChild({ code = 0, writeFile } = {}) {
    const child = new EventEmitter();
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    child.pid = 4242;
    child.kill = () => {};
    setImmediate(() => {
        if (typeof writeFile === 'function') writeFile();
        child.emit('close', code);
    });
    return child;
}

test('normalizeProps fills missing cards and clamps duration', () => {
    const props = normalizeProps({
        title: '  Hello world  ',
        cards: [{ heading: 'One', body: 'A' }],
        durationInFrames: 9999,
    });
    assert.equal(props.title, 'Hello world');
    assert.equal(props.cards.length, 3);
    assert.equal(props.durationInFrames, 300);
    assert.equal(props.width, 1080);
    assert.equal(props.height, 1920);
});

test('parsePropsResponse accepts fenced JSON and falls back on garbage', () => {
    const ok = parsePropsResponse('```json\n{"version":1,"title":"T","cards":[{"heading":"A","body":"1"},{"heading":"B","body":"2"},{"heading":"C","body":"3"}],"endText":"Bye"}\n```');
    assert.equal(ok.source, 'llm');
    assert.equal(ok.props.title, 'T');

    const bad = parsePropsResponse('not json', stubProps());
    assert.equal(bad.source, 'fallback');
    assert.equal(bad.props.title, stubProps().title);
});

test('planRenderArgs builds CLI argv without a shell', () => {
    const args = planRenderArgs({
        entryFile: 'src/index.js',
        compositionId: 'Explainer',
        outPath: '/tmp/out.mp4',
        propsPath: '/tmp/props.json',
    });
    assert.deepEqual(args, [
        'render',
        'src/index.js',
        'Explainer',
        '/tmp/out.mp4',
        '--props=/tmp/props.json',
    ]);
});

test('copyTemplate writes the fixed explainer project', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'remotion-copy-'));
    const templateRoot = path.join(__dirname, '..', 'electron', 'lib', 'remotion-template');
    const projectDir = path.join(tmp, 'project');
    copyTemplate({ templateRoot, projectDir });
    assert.equal(fs.existsSync(path.join(projectDir, 'package.json')), true);
    assert.equal(fs.existsSync(path.join(projectDir, 'src', 'Explainer.js')), true);
    fs.rmSync(tmp, { recursive: true, force: true });
});

test('render with injected spawn writes an mp4 result', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'remotion-render-'));
    const templateRoot = path.join(__dirname, '..', 'electron', 'lib', 'remotion-template');
    const paths = remotionPaths(tmp);
    fs.mkdirSync(path.join(paths.projectDir, 'node_modules', '@remotion', 'cli'), { recursive: true });
    fs.mkdirSync(path.join(paths.projectDir, 'node_modules', 'remotion'), { recursive: true });
    fs.writeFileSync(path.join(paths.projectDir, 'node_modules', 'remotion', 'package.json'), '{}');
    fs.writeFileSync(
        path.join(paths.projectDir, 'node_modules', '@remotion', 'cli', 'remotion-cli.js'),
        'console.log("ok")',
    );
    assert.equal(depsReady(paths.projectDir), true);

    const handlers = createHandlers({
        userDataPath: tmp,
        templateRoot,
        spawnImpl: (bin, args) => {
            const outArg = args.find((a) => typeof a === 'string' && a.endsWith('.mp4'));
            return makeFakeChild({
                writeFile: () => {
                    if (outArg) {
                        fs.mkdirSync(path.dirname(outArg), { recursive: true });
                        fs.writeFileSync(outArg, 'fake-mp4');
                    }
                },
            });
        },
        spawnSyncImpl: () => ({ status: 0, stdout: 'v20.0.0\n', stderr: '' }),
    });

    const status = handlers.getStatus();
    assert.equal(status.nodeOk, true);
    assert.equal(status.templateFound, true);

    const result = await handlers.render({
        props: validateProps({
            title: 'Test',
            cards: [
                { heading: 'A', body: '1' },
                { heading: 'B', body: '2' },
                { heading: 'C', body: '3' },
            ],
            endText: 'Done',
        }),
    });
    assert.equal(result.ok, true);
    assert.equal(result.kind, 'video');
    assert.equal(fs.existsSync(result.outPath), true);
    fs.rmSync(tmp, { recursive: true, force: true });
});
