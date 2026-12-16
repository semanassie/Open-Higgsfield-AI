// Browser entry: loads prompts.md via Vite raw import.

import promptsMd from '../../skills/vr360-pack/prompts.md?raw';
import { getModelById, getI2IModelById, t2iModels, i2iModels } from './models.js';
import {
    VR360_FALLBACK_I2I,
    VR360_FALLBACK_T2I,
    VR360_PREFERRED_I2I,
    VR360_PREFERRED_T2I,
    VR360_STEPS,
    aspectFieldFromModel,
    aspectPayloadKey,
    extractPrompt,
    fillDayPrompt,
    getVr360Prompts as getVr360PromptsFromMd,
    pickVr360Aspect,
    pickVr360Resolution,
    resolveVr360Models,
} from './vr360Core.js';

export {
    VR360_FALLBACK_I2I,
    VR360_FALLBACK_T2I,
    VR360_PREFERRED_I2I,
    VR360_PREFERRED_T2I,
    VR360_STEPS,
    aspectFieldFromModel,
    aspectPayloadKey,
    extractPrompt,
    fillDayPrompt,
    pickVr360Aspect,
    pickVr360Resolution,
    resolveVr360Models,
};

export function getVr360Prompts() {
    return getVr360PromptsFromMd(promptsMd);
}

export function getVr360CatalogIds() {
    const ids = new Set();
    for (const m of t2iModels || []) if (m?.id) ids.add(m.id);
    for (const m of i2iModels || []) if (m?.id) ids.add(m.id);
    return ids;
}

export function getVr360Models() {
    return resolveVr360Models(getVr360CatalogIds());
}

export function getVr360Settings() {
    const { t2i, i2i } = getVr360Models();
    const t2iInfo = getModelById(t2i);
    const i2iInfo = getI2IModelById(i2i);
    const aspect = pickVr360Aspect(aspectFieldFromModel(t2iInfo) || aspectFieldFromModel(i2iInfo));
    const resolution = pickVr360Resolution(t2iInfo?.inputs?.resolution || i2iInfo?.inputs?.resolution);
    return {
        t2i,
        i2i,
        aspect,
        resolution,
        aspectKey: aspectPayloadKey(t2iInfo),
        output_format: t2iInfo?.inputs?.output_format?.enum?.includes('png')
            || t2iInfo?.inputs?.output_format?.enum?.includes('PNG')
            ? 'png'
            : '',
    };
}

export const VR360_PROMPTS_MD = promptsMd;
