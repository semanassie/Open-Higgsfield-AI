const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const REPO_ROOT = path.resolve(__dirname, '..');
const PROMPTS_PATH = path.join(REPO_ROOT, 'skills', 'long-horizon-loop', 'prompts.md');
const SKILL_PATH = path.join(REPO_ROOT, 'skills', 'long-horizon-loop', 'SKILL.md');

test('long-horizon-loop skill files exist', () => {
    assert.ok(fs.existsSync(SKILL_PATH), 'SKILL.md missing');
    assert.ok(fs.existsSync(PROMPTS_PATH), 'prompts.md missing');
});

test('prompts.md exposes plan, verify, and reflect blocks', async () => {
    const md = fs.readFileSync(PROMPTS_PATH, 'utf8');
    const { getLongHorizonPrompts, extractPrompt } = await import('../src/lib/longHorizonCore.js');
    const prompts = getLongHorizonPrompts(md);
    assert.match(prompts.plan, /Success criteria/i);
    assert.match(prompts.verify, /Scorecard/i);
    assert.match(prompts.reflect, /AGENTS\.md/i);
    assert.equal(extractPrompt(md, 'plan'), prompts.plan);
});

test('buildPlanPrompt includes goal', async () => {
    const { buildPlanPrompt } = await import('../src/lib/longHorizonCore.js');
    const out = buildPlanPrompt('TEMPLATE', { goal: 'Ship Gym studio' });
    assert.match(out, /TEMPLATE/);
    assert.match(out, /## GOAL/);
    assert.match(out, /Ship Gym studio/);
    assert.throws(() => buildPlanPrompt('T', { goal: '  ' }), /Goal/);
});

test('buildVerifyPrompt includes goal, plan, evidence', async () => {
    const { buildVerifyPrompt } = await import('../src/lib/longHorizonCore.js');
    const out = buildVerifyPrompt('V-TMPL', {
        goal: 'G1',
        plan: 'P1 milestone',
        evidence: 'tests green',
    });
    assert.match(out, /V-TMPL/);
    assert.match(out, /## GOAL[\s\S]*G1/);
    assert.match(out, /## PLAN[\s\S]*P1 milestone/);
    assert.match(out, /## EVIDENCE[\s\S]*tests green/);
    assert.throws(() => buildVerifyPrompt('V', { goal: 'g', plan: '' }), /Plan/);
});

test('buildReflectPrompt includes prior outputs', async () => {
    const { buildReflectPrompt, resolveModelId, LH_DEFAULT_MODEL_ID } = await import('../src/lib/longHorizonCore.js');
    const out = buildReflectPrompt('R-TMPL', {
        goal: 'G',
        plan: 'P',
        verify: 'Verdict: Ready',
        notes: 'stuck on i18n',
    });
    assert.match(out, /R-TMPL/);
    assert.match(out, /## VERIFY[\s\S]*Verdict: Ready/);
    assert.match(out, /## NOTES[\s\S]*stuck on i18n/);
    assert.equal(resolveModelId(''), LH_DEFAULT_MODEL_ID);
    assert.equal(resolveModelId('gemini-3-8-flash'), 'gemini-3-8-flash');
});
