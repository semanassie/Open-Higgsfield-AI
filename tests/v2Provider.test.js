const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { EventEmitter } = require('events');

const {
    buildExecInvocation,
    discoverBinary,
    isVersionTag,
    missingBinaryMessage,
    parseWslSpec,
    toWslPath,
} = require('../electron/lib/v2Paths');
const {
    buildSaveArgs,
    createHandlers,
    discoverWslBinary,
    probeBinary,
    spawnDiffServer,
    v2StorePaths,
} = require('../electron/lib/v2Provider');

function exists(paths, resolver = path.resolve) {
    const set = new Set(paths.map((entry) => resolver(entry)));
    return (candidate) => set.has(resolver(candidate));
}

test('discoverBinary prefers a saved path that exists', () => {
    const saved = path.posix.join('/opt', 'v2');
    const found = discoverBinary({
        platform: 'linux',
        env: {},
        homedir: '/home/ada',
        savedPath: saved,
        existsSync: exists([saved], path.posix.resolve),
    });
    assert.equal(found, path.posix.resolve(saved));
});

test('discoverBinary uses ~/.local/bin/v2 by default on linux', () => {
    const home = '/home/ada';
    const def = path.posix.join(home, '.local', 'bin', 'v2');
    const found = discoverBinary({
        platform: 'linux',
        env: { PATH: '/usr/bin' },
        homedir: home,
        savedPath: '/missing/v2',
        existsSync: exists([def], path.posix.resolve),
    });
    assert.equal(found, path.posix.resolve(def));
});

test('discoverBinary honors V2_BIN', () => {
    const custom = '/opt/custom/v2';
    const found = discoverBinary({
        platform: 'linux',
        env: { V2_BIN: custom },
        homedir: '/home/ada',
        existsSync: exists([custom], path.posix.resolve),
    });
    assert.equal(found, path.posix.resolve(custom));
});

test('discoverBinary searches Windows default install path', () => {
    const expected = path.win32.join('C:\\Users\\ada\\AppData\\Local', 'Programs', 'v2', 'v2.exe');
    const found = discoverBinary({
        platform: 'win32',
        env: { LOCALAPPDATA: 'C:\\Users\\ada\\AppData\\Local', Path: '' },
        homedir: 'C:\\Users\\ada',
        existsSync: exists([expected], path.win32.resolve),
    });
    assert.equal(found, path.win32.resolve(expected));
});

test('missing binary message points at install docs', () => {
    const linux = missingBinaryMessage({ platform: 'linux' });
    assert.match(linux, /v2\.video\/install\.sh/);
    const win = missingBinaryMessage({ platform: 'win32' });
    assert.match(win, /WSL/);
});

test('parseWslSpec and toWslPath handle Windows WSL specs', () => {
    assert.deepEqual(parseWslSpec('wsl:Ubuntu:/usr/local/bin/v2'), { distro: 'Ubuntu', bin: '/usr/local/bin/v2' });
    assert.deepEqual(parseWslSpec('wsl::/usr/local/bin/v2'), { distro: '', bin: '/usr/local/bin/v2' });
    assert.equal(parseWslSpec('/usr/local/bin/v2'), null);
    assert.equal(toWslPath('C:\\Users\\me\\clip.mp4'), '/mnt/c/Users/me/clip.mp4');
    assert.equal(toWslPath('/mnt/c/already.mp4'), '/mnt/c/already.mp4');
});

test('buildExecInvocation wraps wsl specs and converts import paths', () => {
    const exec = buildExecInvocation({
        binary: 'wsl:Ubuntu:/usr/local/bin/v2',
        args: ['import', 'C:\\Media\\shot.mp4', '--as', 'intro.mp4'],
        cwd: 'C:\\Projects\\demo',
    });
    assert.equal(exec.isWsl, true);
    assert.equal(exec.command, 'wsl.exe');
    assert.equal(exec.cwd, undefined);
    assert.deepEqual(exec.args, [
        '-d', 'Ubuntu',
        '--cd', 'C:\\Projects\\demo',
        '--', '/usr/local/bin/v2',
        'import', '/mnt/c/Media/shot.mp4', '--as', 'intro.mp4',
    ]);
});

test('discoverWslBinary returns wsl spec when wsl finds v2', () => {
    const found = discoverWslBinary({
        platform: 'win32',
        spawnSyncImpl: () => ({ status: 0, stdout: '/usr/local/bin/v2\n' }),
    });
    assert.equal(found, 'wsl::/usr/local/bin/v2');
    assert.equal(discoverWslBinary({ platform: 'linux' }), '');
});

test('spawnDiffServer captures localhost URL and opens browser', async () => {
    let opened = '';
    const spawnImpl = (cmd, args) => {
        assert.equal(cmd, 'wsl.exe');
        assert.ok(args.includes('--no-open'));
        const child = new EventEmitter();
        child.pid = 4242;
        child.stdout = new EventEmitter();
        child.stderr = new EventEmitter();
        child.kill = () => {};
        queueMicrotask(() => {
            child.stdout.emit('data', Buffer.from('serving at http://127.0.0.1:51234\n'));
        });
        return child;
    };
    const res = await spawnDiffServer({
        binary: 'wsl::/usr/local/bin/v2',
        cwd: 'C:\\Projects\\demo',
        spawnImpl,
        openExternal: (url) => { opened = url; },
    });
    assert.equal(res.ok, true);
    assert.equal(res.url, 'http://127.0.0.1:51234');
    assert.equal(opened, 'http://127.0.0.1:51234');
});

test('isVersionTag accepts vN only', () => {
    assert.equal(isVersionTag('v3'), true);
    assert.equal(isVersionTag('v12'), true);
    assert.equal(isVersionTag('3'), false);
    assert.equal(isVersionTag('v3.1'), false);
    assert.equal(isVersionTag('../v3'), false);
});

test('buildSaveArgs requires message, prompts and changes', () => {
    assert.throws(() => buildSaveArgs({}), /one-line title/);
    assert.throws(() => buildSaveArgs({ message: 'x' }), /--prompt/);
    assert.throws(() => buildSaveArgs({ message: 'x', prompts: ['hi'] }), /--change/);
    const args = buildSaveArgs({
        message: 'tighter intro',
        prompts: ['make intro punchier'],
        changes: ['0:04-0:09 video assets/generated/broll.mp4: new b-roll'],
        model: 'claude-opus-5-5',
        resolves: ['c1'],
    });
    assert.deepEqual(args, [
        'save', '-m', 'tighter intro',
        '--prompt', 'make intro punchier',
        '--change', '0:04-0:09 video assets/generated/broll.mp4: new b-roll',
        '--model', 'claude-opus-5-5',
        '--resolves', 'c1',
    ]);
});

test('createHandlers getStatus and setBinaryPath round-trip', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v2-provider-'));
    const fakeBin = path.join(tmp, 'v2');
    fs.writeFileSync(fakeBin, '#!/bin/sh\necho v2 version test\n');
    try {
        const handlers = createHandlers({ userDataPath: tmp, wslLookup: null });
        const status0 = handlers.getStatus();
        assert.equal(status0.found, false);
        const saved = handlers.setBinaryPath(fakeBin);
        assert.equal(saved.binaryPath, path.resolve(fakeBin));
        const status1 = handlers.getStatus();
        assert.equal(status1.found, true);
        assert.equal(status1.binaryPath, path.resolve(fakeBin));
        const paths = v2StorePaths(tmp);
        assert.ok(paths.configPath.endsWith(`${path.sep}v2.json`) || paths.configPath.endsWith('/v2.json'));
    } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
    }
});

test('createHandlers restore rejects bad version tags', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v2-provider-'));
    const fakeBin = path.join(tmp, 'v2');
    fs.writeFileSync(fakeBin, 'ok');
    try {
        const handlers = createHandlers({ userDataPath: tmp, wslLookup: null });
        handlers.setBinaryPath(fakeBin);
        await assert.rejects(() => handlers.restore('../etc'), /v3/);
    } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
    }
});

test('createHandlers probe reports version from fake binary', async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v2-provider-'));
    const fakeBin = path.join(tmp, 'v2-probe');
    fs.writeFileSync(fakeBin, 'unused');
    const spawnImpl = (bin, args) => {
        assert.equal(bin, path.resolve(fakeBin));
        assert.deepEqual(args, ['--version']);
        const child = new EventEmitter();
        child.stdout = new EventEmitter();
        child.stderr = new EventEmitter();
        child.kill = () => {};
        queueMicrotask(() => {
            child.stdout.emit('data', Buffer.from('v2 version v0.1.0\n'));
            child.emit('close', 0);
        });
        return child;
    };
    try {
        const handlers = createHandlers({ userDataPath: tmp, wslLookup: null });
        handlers.setBinaryPath(fakeBin);
        const result = await probeBinary(path.resolve(fakeBin), spawnImpl);
        assert.equal(result.ok, true);
        assert.match(result.version, /v0\.1\.0/);
    } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
    }
});
