const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const REPO_ROOT = path.resolve(__dirname, '..');
const PROMPTS_PATH = path.join(REPO_ROOT, 'skills', 'ai-gym-progress-video', 'prompts.md');
const SKILL_PATH = path.join(REPO_ROOT, 'skills', 'ai-gym-progress-video', 'SKILL.md');

test('ai-gym-progress-video skill files exist', () => {
    assert.ok(fs.existsSync(SKILL_PATH), 'SKILL.md missing');
    assert.ok(fs.existsSync(PROMPTS_PATH), 'prompts.md missing');
});

test('prompts.md exposes portrait, sheet, and video blocks', async () => {
    const md = fs.readFileSync(PROMPTS_PATH, 'utf8');
    const { getGymPrompts, extractPrompt } = await import('../src/lib/gymProgressCore.js');
    const prompts = getGymPrompts(md);
    assert.ok(prompts.portrait.includes('stair climber'));
    assert.ok(prompts.sheet.length > 20);
    assert.ok(prompts.video.length > 50);
    assert.equal(extractPrompt(md, 'portrait'), prompts.portrait);
});

test('buildR2VPayload includes images_list, videos_list, 9:16, duration 11', async () => {
    const { buildR2VPayload, GYM_MODELS } = await import('../src/lib/gymProgressCore.js');
    const built = buildR2VPayload({
        prompt: 'post-workout walk',
        images_list: ['https://cdn.example/sheet.png'],
        videos_list: ['https://cdn.example/video1.mp4'],
    });
    assert.equal(built.model, GYM_MODELS.video);
    assert.equal(built.endpoint, 'wan3.0-prime-reference-to-video');
    assert.deepEqual(built.payload.images_list, ['https://cdn.example/sheet.png']);
    assert.deepEqual(built.payload.videos_list, ['https://cdn.example/video1.mp4']);
    assert.equal(built.payload.aspect_ratio, '9:16');
    assert.equal(built.payload.duration, 11);
    assert.equal(built.payload.resolution, '720p');
    assert.equal(built.payload.prompt, 'post-workout walk');
});

test('buildR2VPayload rejects missing refs', async () => {
    const { buildR2VPayload } = await import('../src/lib/gymProgressCore.js');
    assert.throws(() => buildR2VPayload({ prompt: 'x', images_list: [], videos_list: ['v'] }), /images_list/);
    assert.throws(() => buildR2VPayload({ prompt: 'x', images_list: ['i'], videos_list: [] }), /videos_list/);
    assert.throws(() => buildR2VPayload({ prompt: '', images_list: ['i'], videos_list: ['v'] }), /prompt/);
});

test('generateR2V posts R2V payload via mock fetch', async () => {
    const { buildR2VPayload } = await import('../src/lib/gymProgressCore.js');
    const built = buildR2VPayload({
        model: 'wan3.0-prime-reference-to-video',
        prompt: 'gym exit',
        images_list: ['https://cdn.example/sheet.png'],
        videos_list: ['https://cdn.example/video1.mp4'],
        aspect_ratio: '9:16',
        duration: 11,
    });

    const calls = [];
    const fetchMock = async (url, opts) => {
        calls.push({ url, opts });
        return {
            ok: true,
            async json() {
                return { request_id: 'req-gym-1', outputs: ['https://cdn.example/out.mp4'] };
            },
            async text() {
                return '';
            },
        };
    };

    const key = 'test-key';
    const url = `https://api.muapi.ai/api/v1/${built.endpoint}`;
    const response = await fetchMock(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': key },
        body: JSON.stringify(built.payload),
    });
    assert.equal(response.ok, true);
    assert.equal(calls.length, 1);
    assert.match(calls[0].url, /wan3\.0-prime-reference-to-video/);
    const body = JSON.parse(calls[0].opts.body);
    assert.deepEqual(body.images_list, ['https://cdn.example/sheet.png']);
    assert.deepEqual(body.videos_list, ['https://cdn.example/video1.mp4']);
    assert.equal(body.aspect_ratio, '9:16');
    assert.equal(body.duration, 11);
});
