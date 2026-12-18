// MuAPI any-llm → Remotion explainer props / Kinetic brief. Falls back to stub on failure.

import { muapi } from './muapi.js';
import {
    PROPS_SYSTEM_PROMPT,
    parsePropsResponse,
    stubProps,
} from './remotionPlanParse.js';
import {
    BRIEF_SYSTEM_PROMPT,
    briefToKineticProps,
    parseBriefResponse,
    stubBrief,
} from './filmBrief.js';

/**
 * @param {string} prompt
 * @param {{
 *   callLLM?: (prompt: string, options?: object) => Promise<string>,
 *   fallbackProps?: object,
 *   model?: string,
 * }} [options]
 */
export async function planRemotionProps(prompt, options = {}) {
    const text = typeof prompt === 'string' ? prompt.trim() : '';
    const fallback = options.fallbackProps
        ? JSON.parse(JSON.stringify(options.fallbackProps))
        : stubProps();

    if (!text) {
        return { props: fallback, source: 'prompt-empty' };
    }

    const callLLM = options.callLLM
        || ((p, opts) => muapi.callLLM(p, opts));

    try {
        const raw = await callLLM(
            `User request:\n${text}\n\nReturn only the explainer JSON.`,
            {
                systemPrompt: PROPS_SYSTEM_PROMPT,
                useCase: 'remotion_props_plan',
                model: options.model,
            },
        );
        const parsed = parsePropsResponse(raw, fallback);
        return { ...parsed, raw };
    } catch (error) {
        return {
            props: fallback,
            source: 'fallback',
            error: error.message || String(error),
        };
    }
}

/**
 * Plan a landscape Kinetic brief (beats + treatment) for Remotion.
 * @param {string} prompt
 * @param {{
 *   callLLM?: (prompt: string, options?: object) => Promise<string>,
 *   fallbackBrief?: object,
 *   treatment?: string,
 *   model?: string,
 * }} [options]
 */
export async function planKineticBrief(prompt, options = {}) {
    const text = typeof prompt === 'string' ? prompt.trim() : '';
    const fallback = options.fallbackBrief
        ? JSON.parse(JSON.stringify(options.fallbackBrief))
        : stubBrief(options.treatment);

    if (!text) {
        return {
            brief: fallback,
            props: briefToKineticProps(fallback),
            source: 'prompt-empty',
        };
    }

    const callLLM = options.callLLM
        || ((p, opts) => muapi.callLLM(p, opts));

    try {
        const treatmentHint = options.treatment
            ? `\nPreferred treatment: ${options.treatment}.`
            : '';
        const raw = await callLLM(
            `User request:\n${text}${treatmentHint}\n\nReturn only the film brief JSON.`,
            {
                systemPrompt: BRIEF_SYSTEM_PROMPT,
                useCase: 'remotion_kinetic_plan',
                model: options.model,
            },
        );
        const parsed = parseBriefResponse(raw, fallback);
        return {
            ...parsed,
            props: briefToKineticProps(parsed.brief),
            raw,
        };
    } catch (error) {
        return {
            brief: fallback,
            props: briefToKineticProps(fallback),
            source: 'fallback',
            error: error.message || String(error),
        };
    }
}

export { stubProps, parsePropsResponse, PROPS_SYSTEM_PROMPT } from './remotionPlanParse.js';
export {
    stubBrief,
    parseBriefResponse,
    BRIEF_SYSTEM_PROMPT,
    briefToKineticProps,
} from './filmBrief.js';
