/**
 * Shared film brief helpers for Remotion Kinetic (CommonJS mirror of src/lib/filmBrief.js).
 */

const TREATMENTS = Object.freeze(['launch', 'update', 'article', 'walkthrough']);
const BEAT_EFFECTS = Object.freeze(['hold', 'seam', 'focus']);

const STUB_BRIEF = Object.freeze({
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

function stubBrief(treatment) {
    const base = JSON.parse(JSON.stringify(STUB_BRIEF));
    if (treatment) base.treatment = asTreatment(treatment);
    return base;
}

function normalizeCredit(input, index = 0) {
    const row = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    return {
        asset: asShortString(row.asset, 80, `asset-${index + 1}`),
        source: asShortString(row.source, 120, ''),
        license: asShortString(row.license, 80, ''),
        url: asShortString(row.url, 240, ''),
        credit: asShortString(row.credit || row.attribution, 160, ''),
    };
}

function normalizeBeat(input, index = 0, previousAt = 0) {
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

function normalizeBrief(input) {
    const base = stubBrief();
    const src = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    const treatment = asTreatment(src.treatment);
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

    if (beats[0] && beats[0].effect === 'hold') {
        beats[0] = { ...beats[0], effect: 'focus' };
    }

    const credits = creditsIn
        .slice(0, 12)
        .map((c, i) => normalizeCredit(c, i))
        .filter((c) => c.asset);

    return {
        version: 1,
        treatment,
        format: { width: 1920, height: 1080, fps: 30 },
        promise: asShortString(src.promise || src.logline, 160, base.promise),
        beats,
        credits,
    };
}

function validateBrief(input) {
    const normalized = normalizeBrief(input);
    if (normalized.beats.length < 3 || normalized.beats.length > 8) {
        throw new Error('brief.beats must have 3..8 items');
    }
    return normalized;
}

function briefDurationSec(brief) {
    const b = validateBrief(brief);
    let end = 0;
    for (const beat of b.beats) {
        end = Math.max(end, beat.at + beat.hold);
    }
    return Math.round(end * 100) / 100;
}

function briefDurationInFrames(brief) {
    const b = validateBrief(brief);
    const sec = briefDurationSec(b);
    const frames = Math.round(sec * b.format.fps);
    return clampInt(frames, 8 * 30, 20 * 30, 12 * 30);
}

function briefToKineticProps(input) {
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

function planStillArgs({ entryFile, compositionId, outPath, propsPath, frame }) {
    return [
        'still',
        entryFile,
        compositionId,
        outPath,
        `--frame=${clampInt(frame, 0, 100000, 0)}`,
        `--props=${propsPath}`,
    ];
}

module.exports = {
    TREATMENTS,
    BEAT_EFFECTS,
    STUB_BRIEF,
    stubBrief,
    normalizeBrief,
    validateBrief,
    briefDurationSec,
    briefDurationInFrames,
    briefToKineticProps,
    planStillArgs,
};
