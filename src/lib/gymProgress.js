// Browser entry: loads prompts.md via Vite raw import.

import promptsMd from '../../skills/ai-gym-progress-video/prompts.md?raw';
import {
    GYM_MODELS,
    GYM_SETTINGS,
    GYM_STEPS,
    buildR2VPayload,
    extractPrompt,
    getGymPrompts as getGymPromptsFromMd,
} from './gymProgressCore.js';

export {
    GYM_MODELS,
    GYM_SETTINGS,
    GYM_STEPS,
    buildR2VPayload,
    extractPrompt,
};

export function getGymPrompts() {
    return getGymPromptsFromMd(promptsMd);
}

export const GYM_PROMPTS_MD = promptsMd;
