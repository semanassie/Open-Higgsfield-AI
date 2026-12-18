// Pure shader plan helpers — presetId + uniforms only (no free GLSL).

import {
    SHADER_PRESET_IDS,
    UNIFORM_KEYS,
    getShaderPreset,
    listShaderPresetMeta,
} from './shaderPresets.js';

export const STUB_SHADER_PLAN = Object.freeze({
    version: 1,
    presetId: 'aurora-ribbons',
    durationSec: 6,
    uniforms: { uSpeed: 1, uIntensity: 0.85 },
});

const PRESET_LIST = listShaderPresetMeta()
    .map((p) => `- ${p.id}: ${p.title} [${p.tags.join(', ')}]`)
    .join('\n');

export const SHADER_SYSTEM_PROMPT = `You plan a curated WebGL2 shader preview as JSON only.
Return one JSON object, no markdown fences, no prose, no GLSL source.
Schema:
{
  "version": 1,
  "presetId": string,
  "durationSec": number,
  "uniforms": { "uSpeed": number, "uIntensity": number }
}
Allowed presetId values:
${PRESET_LIST}
Rules:
- version must be 1
- presetId must be one of the allowed ids
- durationSec between 2 and 12
- uniforms may only include uSpeed (0.2..3) and uIntensity (0.2..1.5)
- never invent GLSL, never add other keys`;

export function stubShaderPlan(presetId) {
    const base = JSON.parse(JSON.stringify(STUB_SHADER_PLAN));
    if (typeof presetId === 'string' && SHADER_PRESET_IDS.includes(presetId)) {
        base.presetId = presetId;
        base.uniforms = { ...getShaderPreset(presetId).defaultUniforms };
    }
    return base;
}

function clampNumber(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
}

function asPresetId(value) {
    if (typeof value === 'string' && SHADER_PRESET_IDS.includes(value.trim())) {
        return value.trim();
    }
    return STUB_SHADER_PLAN.presetId;
}

export function normalizeShaderPlan(input) {
    const base = stubShaderPlan();
    const src = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    const presetId = asPresetId(src.presetId);
    const preset = getShaderPreset(presetId);
    const uniformsIn = src.uniforms && typeof src.uniforms === 'object' ? src.uniforms : {};
    const uniforms = {};
    for (const key of UNIFORM_KEYS) {
        const fallback = preset.defaultUniforms[key] ?? base.uniforms[key] ?? 1;
        const min = key === 'uSpeed' ? 0.2 : 0.2;
        const max = key === 'uSpeed' ? 3 : 1.5;
        uniforms[key] = clampNumber(uniformsIn[key], min, max, fallback);
    }
    return {
        version: 1,
        presetId,
        durationSec: clampNumber(src.durationSec, 2, 12, base.durationSec),
        uniforms,
    };
}

export function validateShaderPlan(input) {
    const src = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    if (typeof src.presetId === 'string' && src.presetId.trim()
        && !SHADER_PRESET_IDS.includes(src.presetId.trim())) {
        throw new Error(`unknown presetId: ${src.presetId}`);
    }
    const uniformsIn = src.uniforms && typeof src.uniforms === 'object' ? src.uniforms : {};
    for (const key of Object.keys(uniformsIn)) {
        if (!UNIFORM_KEYS.includes(key)) {
            throw new Error(`uniform not allowed: ${key}`);
        }
    }
    return normalizeShaderPlan(src);
}

function extractJsonObject(raw) {
    if (typeof raw !== 'string') throw new Error('response must be a string');
    const trimmed = raw.trim();
    const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const body = fence ? fence[1].trim() : trimmed;
    const start = body.indexOf('{');
    const end = body.lastIndexOf('}');
    if (start < 0 || end <= start) throw new Error('no JSON object found');
    return JSON.parse(body.slice(start, end + 1));
}

export function parseShaderPlanResponse(raw, fallback) {
    try {
        const parsed = extractJsonObject(raw);
        if (parsed && typeof parsed === 'object' && parsed.glsl) {
            throw new Error('free GLSL is not allowed');
        }
        if (parsed && typeof parsed === 'object' && parsed.source) {
            throw new Error('free GLSL is not allowed');
        }
        return { plan: normalizeShaderPlan(parsed), source: 'llm' };
    } catch (error) {
        return {
            plan: normalizeShaderPlan(fallback || stubShaderPlan()),
            source: 'fallback',
            error: error.message || String(error),
        };
    }
}

/** Every preset source must declare mainImage for the WebGL2 host wrapper. */
export function assertPresetEntrypoints(presets) {
    const list = Array.isArray(presets) ? presets : [];
    for (const preset of list) {
        if (!preset || typeof preset.source !== 'string') {
            throw new Error(`preset ${preset?.id || '?'} missing source`);
        }
        if (!/\bmainImage\s*\(/.test(preset.source)) {
            throw new Error(`preset ${preset.id} missing mainImage entrypoint`);
        }
    }
    return true;
}
