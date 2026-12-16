// Pure VR360 helpers (no Vite assets). Safe for Node tests.

export const VR360_STEPS = Object.freeze([
    'day',
    'evening',
    'depth',
    'normals',
    'emissive',
    'occlusion',
]);

export const VR360_FALLBACK_T2I = 'nano-banana-2-1';
export const VR360_FALLBACK_I2I = 'nano-banana-2-1-edit';
export const VR360_PREFERRED_T2I = 'nano-banana-3';
export const VR360_PREFERRED_I2I = 'nano-banana-3-edit';

/**
 * @param {string} md
 * @param {string} id
 */
export function extractPrompt(md, id) {
    const start = `<!-- prompt:${id} -->`;
    const end = `<!-- /prompt:${id} -->`;
    const i = md.indexOf(start);
    const j = md.indexOf(end);
    if (i === -1 || j === -1 || j <= i) {
        throw new Error(`vr360 prompt "${id}" not found in prompts.md`);
    }
    return md.slice(i + start.length, j).trim();
}

export function getVr360Prompts(md) {
    if (typeof md !== 'string' || !md.trim()) {
        throw new Error('prompts.md content is required');
    }
    const out = {};
    for (const id of VR360_STEPS) {
        out[id] = extractPrompt(md, id);
    }
    return out;
}

/**
 * Fill {{BRIEF}} in the day template.
 * @param {string} template
 * @param {string} brief
 */
export function fillDayPrompt(template, brief) {
    const text = typeof brief === 'string' ? brief.trim() : '';
    if (!text) throw new Error('Scene brief is required');
    return template.replace(/\{\{BRIEF\}\}/g, text);
}

/**
 * Pick T2I / I2I model ids from a catalog id list.
 * @param {Iterable<string>|Set<string>|string[]} availableIds
 */
export function resolveVr360Models(availableIds) {
    const set = availableIds instanceof Set
        ? availableIds
        : new Set(Array.from(availableIds || []).map(String));
    const t2i = set.has(VR360_PREFERRED_T2I) ? VR360_PREFERRED_T2I : VR360_FALLBACK_T2I;
    const i2i = set.has(VR360_PREFERRED_I2I) ? VR360_PREFERRED_I2I : VR360_FALLBACK_I2I;
    return { t2i, i2i };
}

/**
 * Prefer 2:1, else 21:9, else first enum / default.
 * @param {{ enum?: string[], default?: string }|null|undefined} aspectField
 */
export function pickVr360Aspect(aspectField) {
    const list = Array.isArray(aspectField?.enum) ? aspectField.enum.map(String) : [];
    if (list.includes('2:1')) return '2:1';
    if (list.includes('21:9')) return '21:9';
    if (list.includes('16:9')) return '16:9';
    if (aspectField?.default) return String(aspectField.default);
    return list[0] || '21:9';
}

/**
 * Highest listed resolution without inventing tiers.
 * @param {{ enum?: string[], default?: string }|null|undefined} resField
 */
export function pickVr360Resolution(resField) {
    const list = Array.isArray(resField?.enum) ? resField.enum.map(String) : [];
    const rank = (v) => {
        const s = v.toLowerCase();
        if (s.includes('8')) return 8;
        if (s.includes('4')) return 4;
        if (s.includes('2')) return 2;
        if (s.includes('1')) return 1;
        return 0;
    };
    if (!list.length) return resField?.default || '';
    return [...list].sort((a, b) => rank(b) - rank(a))[0];
}

/**
 * Aspect payload key for a model row (`size` vs `aspect_ratio`).
 */
export function aspectPayloadKey(modelInfo) {
    if (modelInfo?.inputs?.size && !modelInfo?.inputs?.aspect_ratio) return 'size';
    return 'aspect_ratio';
}

export function aspectFieldFromModel(modelInfo) {
    return modelInfo?.inputs?.size || modelInfo?.inputs?.aspect_ratio || null;
}
