/**
 * Curated shader plan + preset entrypoint checks.
 * Run: node --test tests/shaderPlanParse.test.js
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import { SHADER_PRESETS } from '../src/lib/shaderPresets.js';
import {
    assertPresetEntrypoints,
    normalizeShaderPlan,
    parseShaderPlanResponse,
    stubShaderPlan,
    validateShaderPlan,
} from '../src/lib/shaderPlanParse.js';

test('normalizeShaderPlan clamps duration and uniforms', () => {
    const plan = normalizeShaderPlan({
        presetId: 'plasma-haze',
        durationSec: 99,
        uniforms: { uSpeed: 99, uIntensity: 0.01 },
    });
    assert.equal(plan.presetId, 'plasma-haze');
    assert.equal(plan.durationSec, 12);
    assert.equal(plan.uniforms.uSpeed, 3);
    assert.equal(plan.uniforms.uIntensity, 0.2);
});

test('unknown presetId falls back in normalize, throws in validate', () => {
    const normalized = normalizeShaderPlan({ presetId: 'not-real' });
    assert.equal(normalized.presetId, stubShaderPlan().presetId);
    assert.throws(() => validateShaderPlan({ presetId: 'not-real' }), /unknown presetId/);
});

test('extra uniforms are rejected by validate', () => {
    assert.throws(
        () => validateShaderPlan({
            presetId: 'aurora-ribbons',
            uniforms: { uSpeed: 1, uHack: 2 },
        }),
        /uniform not allowed/,
    );
});

test('parseShaderPlanResponse rejects free GLSL keys and falls back', () => {
    const bad = parseShaderPlanResponse(
        JSON.stringify({ presetId: 'aurora-ribbons', glsl: 'void main(){}' }),
        stubShaderPlan(),
    );
    assert.equal(bad.source, 'fallback');
    assert.match(bad.error || '', /GLSL|glsl|not allowed/i);

    const ok = parseShaderPlanResponse(
        '```json\n{"version":1,"presetId":"soft-ripples","durationSec":5,"uniforms":{"uSpeed":1.2,"uIntensity":0.9}}\n```',
        stubShaderPlan(),
    );
    assert.equal(ok.source, 'llm');
    assert.equal(ok.plan.presetId, 'soft-ripples');
    assert.equal(ok.plan.durationSec, 5);
});

test('all curated presets expose mainImage entrypoint', () => {
    assert.equal(SHADER_PRESETS.length, 12);
    assert.equal(assertPresetEntrypoints(SHADER_PRESETS), true);
});
