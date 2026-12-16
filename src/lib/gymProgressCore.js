// Pure gym-progress helpers (no Vite assets). Safe for Node tests.

export const GYM_MODELS = Object.freeze({
    portrait: 'seedream-5.5',
    sheet: 'gpt-image-2.6-flare-image-to-image',
    video: 'wan3.0-prime-reference-to-video',
});

export const GYM_SETTINGS = Object.freeze({
    portrait: Object.freeze({ aspect_ratio: '9:16' }),
    sheet: Object.freeze({}),
    video: Object.freeze({
        aspect_ratio: '9:16',
        duration: 11,
        resolution: '720p',
    }),
});

/**
 * Extract a fenced prompt block from prompts.md text.
 * @param {string} md
 * @param {'portrait'|'sheet'|'video'} id
 */
export function extractPrompt(md, id) {
    const start = `<!-- prompt:${id} -->`;
    const end = `<!-- /prompt:${id} -->`;
    const i = md.indexOf(start);
    const j = md.indexOf(end);
    if (i === -1 || j === -1 || j <= i) {
        throw new Error(`gym prompt "${id}" not found in prompts.md`);
    }
    return md.slice(i + start.length, j).trim();
}

export function getGymPrompts(md) {
    if (typeof md !== 'string' || !md.trim()) {
        throw new Error('prompts.md content is required');
    }
    return {
        portrait: extractPrompt(md, 'portrait'),
        sheet: extractPrompt(md, 'sheet'),
        video: extractPrompt(md, 'video'),
    };
}

/**
 * Pure payload builder for Wan 3.0 Prime reference-to-video.
 */
export function buildR2VPayload(params = {}) {
    const model = params.model || GYM_MODELS.video;
    const prompt = typeof params.prompt === 'string' ? params.prompt.trim() : '';
    if (!prompt) throw new Error('R2V prompt is required');
    const images = Array.isArray(params.images_list) ? params.images_list.filter(Boolean) : [];
    const videos = Array.isArray(params.videos_list) ? params.videos_list.filter(Boolean) : [];
    if (!images.length) throw new Error('R2V needs at least one images_list URL (character sheet)');
    if (!videos.length) throw new Error('R2V needs at least one videos_list URL (performance reference)');

    const payload = {
        prompt,
        images_list: images,
        videos_list: videos,
        aspect_ratio: params.aspect_ratio || GYM_SETTINGS.video.aspect_ratio,
        duration: params.duration ?? GYM_SETTINGS.video.duration,
        resolution: params.resolution || GYM_SETTINGS.video.resolution,
    };
    if (params.thinking_mode != null) payload.thinking_mode = Boolean(params.thinking_mode);
    if (params.enable_audio != null) payload.enable_audio = Boolean(params.enable_audio);
    if (params.seed != null && params.seed !== '' && params.seed !== -1) payload.seed = params.seed;

    return { model, endpoint: model, payload };
}

export const GYM_STEPS = Object.freeze([
    Object.freeze({
        id: 'portrait',
        model: GYM_MODELS.portrait,
        settings: GYM_SETTINGS.portrait,
    }),
    Object.freeze({
        id: 'sheet',
        model: GYM_MODELS.sheet,
        settings: GYM_SETTINGS.sheet,
    }),
    Object.freeze({
        id: 'video',
        model: GYM_MODELS.video,
        settings: GYM_SETTINGS.video,
    }),
]);
