// MuAPI any-llm → curated shader plan (presetId only). Falls back to stub.

import { muapi } from './muapi.js';
import {
    SHADER_SYSTEM_PROMPT,
    parseShaderPlanResponse,
    stubShaderPlan,
} from './shaderPlanParse.js';

/**
 * @param {string} prompt
 * @param {{
 *   callLLM?: (prompt: string, options?: object) => Promise<string>,
 *   fallbackPlan?: object,
 *   model?: string,
 * }} [options]
 */
export async function planShaderScene(prompt, options = {}) {
    const text = typeof prompt === 'string' ? prompt.trim() : '';
    const fallback = options.fallbackPlan
        ? JSON.parse(JSON.stringify(options.fallbackPlan))
        : stubShaderPlan();

    if (!text) {
        return { plan: fallback, source: 'prompt-empty' };
    }

    const callLLM = options.callLLM
        || ((p, opts) => muapi.callLLM(p, opts));

    try {
        const raw = await callLLM(
            `User request:\n${text}\n\nReturn only the shader plan JSON (presetId + uniforms). Never include GLSL.`,
            {
                systemPrompt: SHADER_SYSTEM_PROMPT,
                useCase: 'shader_preset_plan',
                model: options.model,
            },
        );
        const parsed = parseShaderPlanResponse(raw, fallback);
        return { ...parsed, raw };
    } catch (error) {
        return {
            plan: fallback,
            source: 'fallback',
            error: error.message || String(error),
        };
    }
}

export {
    stubShaderPlan,
    parseShaderPlanResponse,
    SHADER_SYSTEM_PROMPT,
} from './shaderPlanParse.js';
