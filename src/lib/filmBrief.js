/**
 * Shared film brief: treatment, timed beats, credits.
 * Used by Director planning and Remotion Kinetic (no free React).
 */

export const TREATMENTS = Object.freeze(['launch', 'update', 'article', 'walkthrough']);
export const BEAT_EFFECTS = Object.freeze(['hold', 'seam', 'focus']);

export const TREATMENT_DURATIONS = Object.freeze({
    launch: { minSec: 22, maxSec: 32, defaultSec: 24 },
    update: { minSec: 20, maxSec: 28, defaultSec: 22 },
    article: { minSec: 25, maxSec: 38, defaultSec: 28 },
    walkthrough: { minSec: 16, maxSec: 22, defaultSec: 18 },
});

export const STUB_BRIEF = Object.freeze({
    version: 1,
    treatment: 'launch',
    format: { width: 1920, height: 1080, fps: 30 },
    promise: 'One clear change the viewer can see and remember.',
    beats: [
        { id: 'b1', at: 0, read: 'Name it', change: 'Product opens on the promise', hold: 1.6, effect: 'focus' },
        { id: 'b2', at: 1.6, read: 'Show the move', change: 'One interaction alters several parts', hold: 2.2, effect: 'seam' },
        { id: 'b3', at: 3.8, read: 'Prove it', change: 'Same item used a second way', hold: 2.0, effect: 'hold' },
        { id: 'b4', at: 5.8, read: 'Remember', change: 'Quiet hold on the result', hold: 1.8, effect: 'focus' },
    ],
    credits: [],
});

export const BRIEF_SYSTEM_PROMPT = `You plan a cinematic motion brief as JSON only.
Return one JSON object, no markdown fences, no prose.
Schema:
{
  "version": 1,
  "treatment": "launch" | "update" | "article" | "walkthrough",
  "format": { "width": 1920, "height": 1080, "fps": 30 },
  "promise": string,
  "beats": [
    { "id": string, "at": number, "read": string, "change": string, "hold": number, "effect": "hold" | "seam" | "focus" }
  ],
  "credits": [
    { "asset": string, "source": string, "license": string, "url": string, "credit": string }
  ]
}
Rules:
- version must be 1
- treatment must be one of the four values
- format is landscape 1920×1080 at 30 fps
- promise: one sentence in the viewer's language; mute-test must still work
- beats: 3..8 items; "read" is one short on-screen line (≤ 40 chars); "change" is the visible event (≤ 120 chars)
- hold is seconds the beat stays readable (1.2..2.4); "at" is start time in seconds from 0
- first two seconds must show a visible change; use effect "seam" or "focus" at least once
- typography: one readable line, sans, product-centered
- credits may be empty; when present fill asset/source/license/url/credit
- total duration (last at + hold) between 8 and 20 seconds for Kinetic Remotion`;

export const DIRECTOR_TREATMENT_RULES = `Cinematic treatment rules (apply to the screenplay):
- Open with a visible change in the first two seconds; skip dead setup.
- Keep one visual rule through the film; plan a quiet passage and a busy passage together.
- Give each readable phrase about 1.2–1.8 s; prefer visual storytelling over dialogue.
- Typography in frame: one short sans line, product-centered when UI appears.
- The story must read on mute. Credit any third-party music/still with source and license when known.`;

function clampNumber(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
}

function clampInt(value, min, max, fallback) {
    return Math.round(clampNumber(value, min, max, fallback));
}

function asShortString(value, max, fallback = '') {
    if (typeof value !== 'string') return fallback;
    const trimmed = value.trim().replace(/\s+/g, ' ');
    if (!trimmed) return fallback;
    return trimmed.slice(0, max);
}

function asTreatment(value) {
    const t = typeof value === 'string' ? value.trim().toLowerCase() : '';
    return TREATMENTS.includes(t) ? t : 'launch';
}

function asEffect(value) {
    const e = typeof value === 'string' ? value.trim().toLowerCase() : '';
    return BEAT_EFFECTS.includes(e) ? e : 'hold';
}

export function stubBrief(treatment) {
    const base = JSON.parse(JSON.stringify(STUB_BRIEF));
    if (treatment) base.treatment = asTreatment(treatment);
    return base;
}

export function normalizeCredit(input, index = 0) {
    const row = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    return {
        asset: asShortString(row.asset, 80, `asset-${index + 1}`),
        source: asShortString(row.source, 120, ''),
        license: asShortString(row.license, 80, ''),
        url: asShortString(row.url, 240, ''),
        credit: asShortString(row.credit || row.attribution, 160, ''),
    };
}

export function normalizeBeat(input, index = 0, previousAt = 0) {
    const row = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    const hold = clampNumber(row.hold, 1.2, 2.4, 1.6);
    const at = clampNumber(row.at, 0, 120, previousAt);
    return {
        id: asShortString(row.id, 32, `b${index + 1}`),
        at: Math.round(at * 100) / 100,
        read: asShortString(row.read || row.line || row.text, 40, `Beat ${index + 1}`),
        change: asShortString(row.change || row.action || row.visual, 120, 'Visible change'),
        hold: Math.round(hold * 100) / 100,
        effect: asEffect(row.effect),
    };
}

export function normalizeBrief(input) {
    const base = stubBrief();
    const src = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    const treatment = asTreatment(src.treatment);
    const formatIn = src.format && typeof src.format === 'object' ? src.format : {};
    const beatsIn = Array.isArray(src.beats) ? src.beats : base.beats;
    const creditsIn = Array.isArray(src.credits) ? src.credits : [];

    let previousAt = 0;
    const beats = beatsIn.slice(0, 8).map((beat, index) => {
        const normalized = normalizeBeat(beat, index, previousAt);
        previousAt = normalized.at + normalized.hold;
        return normalized;
    });

    while (beats.length < 3) {
        const stub = base.beats[beats.length % base.beats.length];
        const at = beats.length ? beats[beats.length - 1].at + beats[beats.length - 1].hold : 0;
        beats.push(normalizeBeat({ ...stub, at, id: `b${beats.length + 1}` }, beats.length, at));
    }

    // Ensure first two seconds include a visible change effect when possible
    if (beats[0] && beats[0].effect === 'hold') {
        beats[0] = { ...beats[0], effect: 'focus' };
    }

    const credits = creditsIn
        .slice(0, 12)
        .map((c, i) => normalizeCredit(c, i))
        .filter((c) => c.asset);

    void formatIn;
    return {
        version: 1,
        treatment,
        format: {
            width: 1920,
            height: 1080,
            fps: 30,
        },
        promise: asShortString(src.promise || src.logline, 160, base.promise),
        beats,
        credits,
    };
}

export function validateBrief(input) {
    const normalized = normalizeBrief(input);
    if (normalized.beats.length < 3 || normalized.beats.length > 8) {
        throw new Error('brief.beats must have 3..8 items');
    }
    return normalized;
}

export function briefDurationSec(brief) {
    const b = validateBrief(brief);
    let end = 0;
    for (const beat of b.beats) {
        end = Math.max(end, beat.at + beat.hold);
    }
    return Math.round(end * 100) / 100;
}

export function briefDurationInFrames(brief) {
    const b = validateBrief(brief);
    const sec = briefDurationSec(b);
    const frames = Math.round(sec * b.format.fps);
    return clampInt(frames, 8 * 30, 20 * 30, 12 * 30);
}

/**
 * Remotion Kinetic props: brief + derived duration/geometry.
 */
export function briefToKineticProps(input) {
    const brief = validateBrief(input);
    const durationInFrames = briefDurationInFrames(brief);
    return {
        ...brief,
        durationInFrames,
        fps: brief.format.fps,
        width: brief.format.width,
        height: brief.format.height,
    };
}

export function extractJsonObject(raw) {
    if (typeof raw !== 'string') throw new Error('response must be a string');
    const trimmed = raw.trim();
    const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const body = fence ? fence[1].trim() : trimmed;
    const start = body.indexOf('{');
    const end = body.lastIndexOf('}');
    if (start < 0 || end <= start) throw new Error('no JSON object found');
    return JSON.parse(body.slice(start, end + 1));
}

export function parseBriefResponse(raw, fallback) {
    try {
        const parsed = extractJsonObject(raw);
        return { brief: validateBrief(parsed), source: 'llm' };
    } catch (error) {
        return {
            brief: validateBrief(fallback || stubBrief()),
            source: 'fallback',
            error: error.message || String(error),
        };
    }
}

/**
 * Derive a short beat list from a Director screenplay for storage alongside shots.
 */
export function beatsFromScreenplay(screenplay, shotCount = 4) {
    const title = asShortString(screenplay?.title, 40, 'Untitled');
    const logline = asShortString(screenplay?.logline || screenplay?.promise, 120, STUB_BRIEF.promise);
    const n = clampInt(shotCount, 3, 8, 4);
    const scenes = Array.isArray(screenplay?.scenes)
        ? screenplay.scenes
        : String(screenplay?.scenesText || '')
            .split(/\n\s*\n/)
            .map((block) => block.trim())
            .filter(Boolean)
            .map((block) => ({ action: block.slice(0, 120) }));

    const beats = [];
    let at = 0;
    for (let i = 0; i < n; i++) {
        const scene = scenes[i] || {};
        const hold = 1.5;
        const effect = i === 0 ? 'focus' : i === 1 ? 'seam' : i === n - 1 ? 'focus' : 'hold';
        beats.push(normalizeBeat({
            id: `b${i + 1}`,
            at,
            read: i === 0 ? title : asShortString(scene.heading || `Beat ${i + 1}`, 40, `Beat ${i + 1}`),
            change: asShortString(scene.action || scene.description || logline, 120, logline),
            hold,
            effect,
        }, i, at));
        at += hold;
    }

    return validateBrief({
        treatment: 'walkthrough',
        promise: logline || title,
        beats,
        credits: Array.isArray(screenplay?.credits) ? screenplay.credits : [],
    });
}

export function suggestedDurationSec(treatment) {
    const key = asTreatment(treatment);
    return TREATMENT_DURATIONS[key].defaultSec;
}
