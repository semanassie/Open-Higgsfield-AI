// Browser entry: loads prompts.md via Vite raw import.

import promptsMd from '../../skills/long-horizon-loop/prompts.md?raw';
import {
    LH_CHEAP_MODEL_ID,
    LH_DEFAULT_MODEL_ID,
    LH_STEPS,
    buildPlanPrompt,
    buildReflectPrompt,
    buildVerifyPrompt,
    extractPrompt,
    getLongHorizonPrompts as getLongHorizonPromptsFromMd,
    resolveModelId,
} from './longHorizonCore.js';

export {
    LH_CHEAP_MODEL_ID,
    LH_DEFAULT_MODEL_ID,
    LH_STEPS,
    buildPlanPrompt,
    buildReflectPrompt,
    buildVerifyPrompt,
    extractPrompt,
    resolveModelId,
};

export function getLongHorizonPrompts() {
    return getLongHorizonPromptsFromMd(promptsMd);
}

export const LH_PROMPTS_MD = promptsMd;
