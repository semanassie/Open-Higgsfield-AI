/**
 * Seedance 2.5 prompt catalog API for Video Studio.
 */

import { SEEDANCE_PROMPTS } from './seedancePrompts.data.js';

export { SEEDANCE_PROMPTS };

export const DEFAULT_SEEDANCE_MODEL = 'seedance-v2.0-t2v';

export function normalizeCategory(raw) {
    if (typeof raw !== 'string') return 'Other';
    return raw
        .replace(/&amp;/gi, '&')
        .replace(/\s+/g, ' ')
        .trim() || 'Other';
}

export function getPromptById(id) {
    if (typeof id !== 'string' || !id) return null;
    return SEEDANCE_PROMPTS.find((p) => p.id === id) || null;
}

export function listCategories() {
    const set = new Set();
    for (const p of SEEDANCE_PROMPTS) {
        set.add(normalizeCategory(p.category));
    }
    return [...set].sort((a, b) => a.localeCompare(b));
}

/**
 * @param {{ category?: string, query?: string }} [opts]
 */
export function searchPrompts(opts = {}) {
    const category = opts.category ? normalizeCategory(opts.category) : '';
    const query = typeof opts.query === 'string' ? opts.query.trim().toLowerCase() : '';

    return SEEDANCE_PROMPTS.filter((p) => {
        if (category && category !== 'All' && normalizeCategory(p.category) !== category) {
            return false;
        }
        if (!query) return true;
        const hay = [
            p.title,
            p.summary,
            p.category,
            p.difficulty,
            ...(Array.isArray(p.tags) ? p.tags : []),
        ]
            .join(' ')
            .toLowerCase();
        return hay.includes(query);
    });
}

export function isSeedanceModelId(modelId) {
    return typeof modelId === 'string' && modelId.toLowerCase().includes('seedance');
}

/**
 * Pick nearest supported duration from model option list.
 * @param {number|null|undefined} durationSec
 * @param {Array<number|string>} options
 */
export function nearestDurationOption(durationSec, options) {
    if (!Number.isFinite(durationSec) || !Array.isArray(options) || !options.length) {
        return null;
    }
    const nums = options
        .map((o) => Number(o))
        .filter((n) => Number.isFinite(n));
    if (!nums.length) return null;
    let best = nums[0];
    let bestDist = Math.abs(best - durationSec);
    for (const n of nums) {
        const d = Math.abs(n - durationSec);
        if (d < bestDist) {
            best = n;
            bestDist = d;
        }
    }
    return best;
}
