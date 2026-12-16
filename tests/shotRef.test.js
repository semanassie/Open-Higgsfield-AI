const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const REPO_ROOT = path.resolve(__dirname, '..');
const PROMPTS_PATH = path.join(REPO_ROOT, 'skills', 'shot-ref', 'prompts.md');
const SKILL_PATH = path.join(REPO_ROOT, 'skills', 'shot-ref', 'SKILL.md');

test('shot-ref skill files exist', () => {
    assert.ok(fs.existsSync(SKILL_PATH), 'SKILL.md missing');
    assert.ok(fs.existsSync(PROMPTS_PATH), 'prompts.md missing');
});

test('prompts.md exposes system block', async () => {
    const md = fs.readFileSync(PROMPTS_PATH, 'utf8');
    const { getShotRefSystemPrompt } = await import('../src/lib/shotRefCore.js');
    const system = getShotRefSystemPrompt(md);
    assert.ok(system.length > 40);
    assert.match(system, /@Image/i);
    assert.match(system, /@Video/i);
    assert.match(system, /Never add face-filter bypass/i);
});

test('normalizeShotTags maps Chinese and lowercase tags', async () => {
    const { normalizeShotTags } = await import('../src/lib/shotRefCore.js');
    assert.equal(
        normalizeShotTags('Replace @图片1 and @image2; follow @视频1 / @video1'),
        'Replace @Image1 and @Image2; follow @Video1 / @Video1',
    );
    assert.equal(normalizeShotTags('@Image 3 and @Video 2'), '@Image3 and @Video2');
});

test('buildShotRefPayload requires prompt, images, video', async () => {
    const { buildShotRefPayload, SHOT_REF_MODEL, SHOT_REF_SETTINGS } = await import('../src/lib/shotRefCore.js');
    assert.throws(() => buildShotRefPayload({}), /prompt/i);
    assert.throws(
        () => buildShotRefPayload({ prompt: 'x', videos_list: ['v'] }),
        /images_list/i,
    );
    assert.throws(
        () => buildShotRefPayload({ prompt: 'x', images_list: ['a'] }),
        /videos_list/i,
    );

    const built = buildShotRefPayload({
        prompt: 'Use @图片1 with @video1',
        images_list: ['https://img/1.png', '', 'https://img/2.png'],
        videos_list: ['https://vid/1.mp4', 'https://vid/extra.mp4'],
    });
    assert.equal(built.model, SHOT_REF_MODEL);
    assert.equal(built.endpoint, SHOT_REF_MODEL);
    assert.equal(built.payload.prompt, 'Use @Image1 with @Video1');
    assert.deepEqual(built.payload.images_list, ['https://img/1.png', 'https://img/2.png']);
    assert.deepEqual(built.payload.videos_list, ['https://vid/1.mp4']);
    assert.equal(built.payload.omni_reference_task_type, 'reference');
    assert.equal(built.payload.resolution, SHOT_REF_SETTINGS.resolution);
    assert.equal(built.payload.aspect_ratio, SHOT_REF_SETTINGS.aspect_ratio);
    assert.equal(built.payload.duration, SHOT_REF_SETTINGS.duration);
    assert.equal(built.payload.thinking_mode, undefined);
    assert.equal(built.payload.enable_audio, undefined);
});

test('draftShotPrompt lists labels and notes', async () => {
    const { draftShotPrompt } = await import('../src/lib/shotRefCore.js');
    const out = draftShotPrompt({
        labels: ['cabin', 'hero'],
        notes: 'Shot 1 hard cut',
    });
    assert.match(out, /@Video1/);
    assert.match(out, /@Image1 = cabin/);
    assert.match(out, /@Image2 = hero/);
    assert.match(out, /Shot 1 hard cut/);
    assert.doesNotMatch(out, /sunglasses|mask/i);
});

test('models.js catalogs seedance-2.5-omni-reference', () => {
    const src = fs.readFileSync(path.join(REPO_ROOT, 'packages', 'studio', 'src', 'models.js'), 'utf8');
    assert.match(src, /"id": "seedance-2\.5-omni-reference"/);
});
