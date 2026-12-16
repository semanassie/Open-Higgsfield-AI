const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const REPO_ROOT = path.resolve(__dirname, '..');
const PROMPTS_PATH = path.join(REPO_ROOT, 'skills', 'vr360-pack', 'prompts.md');
const SKILL_PATH = path.join(REPO_ROOT, 'skills', 'vr360-pack', 'SKILL.md');

test('vr360-pack skill files exist', () => {
    assert.ok(fs.existsSync(SKILL_PATH), 'SKILL.md missing');
    assert.ok(fs.existsSync(PROMPTS_PATH), 'prompts.md missing');
});

test('prompts.md exposes all six blocks', async () => {
    const md = fs.readFileSync(PROMPTS_PATH, 'utf8');
    const { getVr360Prompts, VR360_STEPS } = await import('../src/lib/vr360Core.js');
    const prompts = getVr360Prompts(md);
    for (const id of VR360_STEPS) {
        assert.ok(prompts[id] && prompts[id].length > 20, `missing ${id}`);
    }
    assert.match(prompts.day, /\{\{BRIEF\}\}/);
    assert.match(prompts.depth, /depth/i);
    assert.match(prompts.normals, /normal/i);
});

test('fillDayPrompt injects brief', async () => {
    const { fillDayPrompt } = await import('../src/lib/vr360Core.js');
    const out = fillDayPrompt('Scene:\n{{BRIEF}}\nEnd', 'cabin by a lake');
    assert.match(out, /cabin by a lake/);
    assert.doesNotMatch(out, /\{\{BRIEF\}\}/);
    assert.throws(() => fillDayPrompt('x {{BRIEF}}', '  '), /brief/i);
});

test('resolveVr360Models prefers nano-banana-3 when listed', async () => {
    const {
        resolveVr360Models,
        VR360_PREFERRED_T2I,
        VR360_PREFERRED_I2I,
        VR360_FALLBACK_T2I,
        VR360_FALLBACK_I2I,
    } = await import('../src/lib/vr360Core.js');
    assert.deepEqual(
        resolveVr360Models(['nano-banana-3', 'nano-banana-3-edit', 'nano-banana-2-1']),
        { t2i: VR360_PREFERRED_T2I, i2i: VR360_PREFERRED_I2I },
    );
    assert.deepEqual(
        resolveVr360Models(['nano-banana-2-1', 'nano-banana-2-1-edit']),
        { t2i: VR360_FALLBACK_T2I, i2i: VR360_FALLBACK_I2I },
    );
});

test('pickVr360Aspect prefers 2:1 then 21:9', async () => {
    const { pickVr360Aspect, pickVr360Resolution } = await import('../src/lib/vr360Core.js');
    assert.equal(pickVr360Aspect({ enum: ['1:1', '2:1', '21:9'] }), '2:1');
    assert.equal(pickVr360Aspect({ enum: ['1:1', '21:9', '16:9'] }), '21:9');
    assert.equal(pickVr360Aspect({ enum: ['1:1'], default: '1:1' }), '1:1');
    assert.equal(pickVr360Resolution({ enum: ['1K', '2K', '4K', '8K'] }), '8K');
    assert.equal(pickVr360Resolution({ enum: ['1k', '2k', '4k'] }), '4k');
});

test('models.js catalogs nano-banana-3 family', () => {
    const src = fs.readFileSync(path.join(REPO_ROOT, 'packages', 'studio', 'src', 'models.js'), 'utf8');
    assert.match(src, /"id": "nano-banana-3"/);
    assert.match(src, /"id": "nano-banana-3-edit"/);
    assert.match(src, /"id": "nano-banana-3-upscale"/);
});
