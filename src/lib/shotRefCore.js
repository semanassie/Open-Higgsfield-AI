// Pure shot-ref helpers (no Vite assets). Safe for Node tests.

export const SHOT_REF_MODEL = 'seedance-2.5-omni-reference';

export const SHOT_REF_SETTINGS = Object.freeze({
    resolution: '720p',
    duration: 5,
    aspect_ratio: '16:9',
    omni_reference_task_type: 'reference',
    maxImages: 12,
});

/**
 * Normalize Chinese / lowercase @-tags to Seedance Omni form.
 * @图片N / @imageN / @ImageN → @ImageN
 * @视频N / @videoN / @VideoN → @VideoN
 * @param {string} text
 */
export function normalizeShotTags(text) {
    if (typeof text !== 'string') return '';
    return text
        .replace(/@图片\s*(\d+)/gi, (_, n) => `@Image${n}`)
        .replace(/@image\s*(\d+)/gi, (_, n) => `@Image${n}`)
        .replace(/@Image\s*(\d+)/g, (_, n) => `@Image${n}`)
        .replace(/@视频\s*(\d+)/gi, (_, n) => `@Video${n}`)
        .replace(/@video\s*(\d+)/gi, (_, n) => `@Video${n}`)
        .replace(/@Video\s*(\d+)/g, (_, n) => `@Video${n}`);
}

/**
 * Build MuAPI payload for Seedance 2.5 Omni Reference.
 * @param {object} params
 */
export function buildShotRefPayload(params = {}) {
    const model = params.model || SHOT_REF_MODEL;
    const promptRaw = typeof params.prompt === 'string' ? params.prompt.trim() : '';
    if (!promptRaw) throw new Error('Shot Ref prompt is required');
    const prompt = normalizeShotTags(promptRaw);

    const images = Array.isArray(params.images_list)
        ? params.images_list.filter(Boolean).slice(0, SHOT_REF_SETTINGS.maxImages)
        : [];
    const videos = Array.isArray(params.videos_list)
        ? params.videos_list.filter(Boolean).slice(0, 1)
        : [];
    if (!images.length) throw new Error('Shot Ref needs at least one images_list URL');
    if (!videos.length) throw new Error('Shot Ref needs one videos_list URL (reference clip)');

    const duration = Number(params.duration ?? SHOT_REF_SETTINGS.duration);
    if (!Number.isFinite(duration) || duration < 4 || duration > 30) {
        throw new Error('Shot Ref duration must be between 4 and 30 seconds');
    }

    const payload = {
        prompt,
        images_list: images,
        videos_list: videos,
        resolution: params.resolution || SHOT_REF_SETTINGS.resolution,
        duration,
        aspect_ratio: params.aspect_ratio || SHOT_REF_SETTINGS.aspect_ratio,
        omni_reference_task_type: SHOT_REF_SETTINGS.omni_reference_task_type,
    };

    return { model, endpoint: model, payload };
}

/**
 * User message for the LLM that drafts a timed shot list.
 * System instructions come from skills/shot-ref/prompts.md.
 * @param {{ labels?: string[], notes?: string }} opts
 */
export function draftShotPrompt(opts = {}) {
    const labels = Array.isArray(opts.labels)
        ? opts.labels.map((l, i) => String(l || '').trim() || `Image ${i + 1}`)
        : [];
    const notes = typeof opts.notes === 'string' ? opts.notes.trim() : '';

    const lines = [
        'Draft a timed shot-list prompt for Seedance 2.5 Omni Reference.',
        'Use ONLY these asset tags (order matches upload order):',
        '@Video1 = reference performance / timing clip',
    ];
    labels.forEach((label, i) => {
        lines.push(`@Image${i + 1} = ${label}`);
    });
    if (!labels.length) {
        lines.push('(No still labels yet — assume the user will attach stills as @Image1… in upload order.)');
    }
    lines.push('');
    lines.push('User notes / pasted shot list:');
    lines.push(notes || '(none — invent a short cinematic replacement brief that follows @Video1 timing)');
    lines.push('');
    lines.push('Output the final prompt text only. No markdown fences. No face-filter bypass tips.');
    return lines.join('\n');
}

/**
 * Extract a fenced block from prompts.md.
 * @param {string} md
 * @param {string} id
 */
export function extractPrompt(md, id) {
    const start = `<!-- prompt:${id} -->`;
    const end = `<!-- /prompt:${id} -->`;
    const i = md.indexOf(start);
    const j = md.indexOf(end);
    if (i === -1 || j === -1 || j <= i) {
        throw new Error(`shot-ref prompt "${id}" not found in prompts.md`);
    }
    return md.slice(i + start.length, j).trim();
}

export function getShotRefSystemPrompt(md) {
    if (typeof md !== 'string' || !md.trim()) {
        throw new Error('prompts.md content is required');
    }
    return extractPrompt(md, 'system');
}
