const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const {
    copyEcomTemplate,
    copyStorySeed,
    defaultEcomAssetsRoot,
    normalizeEpisodeType,
    planEcomBuildArgs,
    sanitizeEpisodeId,
    validateEcomEpisode,
} = require('../electron/lib/ecomEpisode');

const REPO_ROOT = path.resolve(__dirname, '..');
const ASSETS = defaultEcomAssetsRoot(REPO_ROOT);

test('normalizeEpisodeType and sanitizeEpisodeId', () => {
    assert.equal(normalizeEpisodeType('ECOM'), 'ecom');
    assert.equal(normalizeEpisodeType('nope'), 'generic');
    assert.equal(sanitizeEpisodeId('My Ep!'), 'MyEp');
    assert.match(sanitizeEpisodeId(''), /^ep-\d+$/);
});

test('validateEcomEpisode accepts vendored template', () => {
    const raw = JSON.parse(fs.readFileSync(path.join(ASSETS, 'episode.json'), 'utf8'));
    const data = validateEcomEpisode(raw);
    assert.equal(data.type, 'ecom');
    assert.equal(data.shots.length, 4);
    assert.deepEqual(data.frame, [720, 1280]);
    assert.equal(data.totalFrames, 524);
});

test('validateEcomEpisode rejects bad payloads', () => {
    assert.throws(() => validateEcomEpisode({ type: 'story' }), /ecom/);
    assert.throws(() => validateEcomEpisode({ type: 'ecom', frame: [720], shots: [{}, {}, {}, {}], totalFrames: 10 }), /frame/);
    assert.throws(() => validateEcomEpisode({ type: 'ecom', frame: [720, 1280], shots: [{ start: 1, end: 2 }], totalFrames: 10 }), /4 shots/);
});

test('copyEcomTemplate copies episode.json and build.py', () => {
    assert.ok(fs.existsSync(ASSETS));
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ecom-copy-'));
    const dest = path.join(tmp, 'project');
    try {
        const copied = copyEcomTemplate({ assetsRoot: ASSETS, projectPath: dest });
        assert.equal(copied.type, 'ecom');
        assert.ok(fs.existsSync(copied.episodePath));
        assert.ok(fs.existsSync(copied.buildPath));
        assert.ok(fs.existsSync(path.join(dest, 'assets', 'README.txt')));
        validateEcomEpisode(JSON.parse(fs.readFileSync(copied.episodePath, 'utf8')));
    } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
    }
});

test('copyStorySeed writes shot.json', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'story-seed-'));
    const dest = path.join(tmp, 'project');
    try {
        const copied = copyStorySeed({ projectPath: dest });
        assert.equal(copied.type, 'story');
        const shot = JSON.parse(fs.readFileSync(copied.shotPath, 'utf8'));
        assert.equal(shot.type, 'story');
        assert.deepEqual(shot.frame, [1080, 1920]);
    } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
    }
});

test('planEcomBuildArgs orders blender flags', () => {
    const args = planEcomBuildArgs({
        blenderBin: 'blender',
        buildScript: '/p/build.py',
        episodePath: '/p/episode.json',
        blendOut: '/p/scene.blend',
    });
    assert.deepEqual(args, [
        '-b', '-P', '/p/build.py', '--',
        '--episode', '/p/episode.json',
        '--out', '/p/scene.blend',
    ]);
});
