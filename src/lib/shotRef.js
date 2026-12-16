// Browser entry: loads prompts.md via Vite raw import.

import promptsMd from '../../skills/shot-ref/prompts.md?raw';
import {
    SHOT_REF_MODEL,
    SHOT_REF_SETTINGS,
    buildShotRefPayload,
    draftShotPrompt,
    extractPrompt,
    getShotRefSystemPrompt as getShotRefSystemPromptFromMd,
    normalizeShotTags,
} from './shotRefCore.js';

export {
    SHOT_REF_MODEL,
    SHOT_REF_SETTINGS,
    buildShotRefPayload,
    draftShotPrompt,
    extractPrompt,
    normalizeShotTags,
};

export function getShotRefSystemPrompt() {
    return getShotRefSystemPromptFromMd(promptsMd);
}

export const SHOT_REF_PROMPTS_MD = promptsMd;
