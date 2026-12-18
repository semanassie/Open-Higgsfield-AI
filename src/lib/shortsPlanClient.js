// MuAPI any-llm → coded 3D shorts brief. Falls back to stub on failure.

import { muapi } from './muapi.js';
import {
    SHORTS_SYSTEM_PROMPT,
    parseShortsBriefResponse,
    stubShortsBrief,
} from './shortsBrief.js';

/**
 * @param {string} prompt
 * @param {{
 *   callLLM?: (prompt: string, options?: object) => Promise<string>,
 *   fallbackBrief?: object,
 *   animal?: string,
 *   model?: string,
 * }} [options]
 */
export async function planShortsBrief(prompt, options = {}) {
    const text = typeof prompt === 'string' ? prompt.trim() : '';
    const fallback = options.fallbackBrief
        ? JSON.parse(JSON.stringify(options.fallbackBrief))
        : stubShortsBrief(options.animal);

    if (!text) {
        return { brief: fallback, source: 'prompt-empty' };
    }

    const callLLM = options.callLLM
        || ((p, opts) => muapi.callLLM(p, opts));

    try {
        const animalHint = options.animal
            ? `\nPreferred animal lead: ${options.animal}.`
            : '';
        const raw = await callLLM(
            `User request:\n${text}${animalHint}\n\nReturn only the shorts brief JSON.`,
            {
                systemPrompt: SHORTS_SYSTEM_PROMPT,
                useCase: 'coded_3d_shorts_plan',
                model: options.model,
            },
        );
        const parsed = parseShortsBriefResponse(raw, fallback);
        return { ...parsed, raw };
    } catch (error) {
        return {
            brief: fallback,
            source: 'fallback',
            error: error.message || String(error),
        };
    }
}

export {
    stubShortsBrief,
    parseShortsBriefResponse,
    SHORTS_SYSTEM_PROMPT,
} from './shortsBrief.js';
