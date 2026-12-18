/**
 * CommonJS mirror of src/lib/shortsBrief.js for Electron.
 */

const ANIMALS = Object.freeze(['snake', 'fish', 'crab', 'hermit']);
const BEAT_KINDS = Object.freeze(['hook', 'loop', 'falseEnding', 'twist', 'rule']);
const PROP_CATALOG = Object.freeze([
    'lid',
    'heat_mat',
    'hide_a',
    'hide_b',
    'bowl',
    'bedding',
    'branch',
    'moss',
    'thermostat',
    'water_dish',
    'substrate',
    'decor',
]);

const SHORTS_FORMAT = Object.freeze({
    width: 1080,
    height: 1920,
    fps: 30,
    targetMinSec: 105,
    targetMaxSec: 110,
});

const STUB_SHORTS_BRIEF = Object.freeze({
    version: 1,
    animal: 'snake',
    topic: 'the perfect home for a corn snake',
    promise: 'An empty tank becomes a complete, looping home.',
    format: { ...SHORTS_FORMAT },
    props: ['lid', 'heat_mat', 'hide_a', 'bowl', 'bedding', 'branch'],
    beats: [
        {
            id: 'hook',
            kind: 'hook',
            sentences: [
                'This bare tank looks fine at first glance.',
                'Then the snake glass-surfs, looking for cover.',
                'So you add a mesh lid that snaps shut.',
            ],
        },
        {
            id: 'loop1',
            kind: 'loop',
            sentences: [
                'When nights cool, the snake seeks warm glass.',
                'Snakes need a heat gradient, not room air.',
                'So you add a heat mat under one end.',
                'Warmth rises through the floor on a thermostat.',
                "That's the heat mat.",
            ],
        },
        {
            id: 'loop2',
            kind: 'loop',
            sentences: [
                'When startled, it freezes in the open.',
                'A hide gives a dark, tight retreat.',
                'So you add a cork hide on the warm side.',
                'The snake coils inside and settles.',
                "That's the warm hide.",
            ],
        },
        {
            id: 'falseEnding',
            kind: 'falseEnding',
            sentences: [
                'Now it has everything — except fresh water.',
                'So you add a shallow water bowl.',
            ],
        },
        {
            id: 'twist',
            kind: 'twist',
            sentences: [
                'It strikes the glass and looks fierce.',
                'That is normal exploring, not an attack on you.',
                'Rewind: give space, then check the hide.',
            ],
        },
        {
            id: 'rule',
            kind: 'rule',
            sentences: [
                'If your snake glass-surfs, add cover and heat first.',
                'Smoke clears — empty tank again, ready to loop.',
            ],
        },
    ],
    cues: [
        { id: 'lid', sentenceIndex: 2, word: 'lid' },
        { id: 'heat_mat', sentenceIndex: 5, word: 'mat' },
        { id: 'hide_a', sentenceIndex: 10, word: 'hide' },
        { id: 'bowl', sentenceIndex: 15, word: 'bowl' },
    ],
});

const SHORTS_SYSTEM_PROMPT = `You plan a coded 3D fill-the-set Short as JSON only.
Return one JSON object, no markdown fences, no prose.
Schema:
{
  "version": 1,
  "animal": "snake" | "fish" | "crab" | "hermit",
  "topic": string,
  "promise": string,
  "format": { "width": 1080, "height": 1920, "fps": 30 },
  "props": string[],
  "beats": [
    { "id": string, "kind": "hook" | "loop" | "falseEnding" | "twist" | "rule", "sentences": string[] }
  ],
  "cues": [
    { "id": string, "sentenceIndex": number, "word": string }
  ]
}
Rules:
- version must be 1; format is always 1080x1920 at 30 fps
- animal must be one of the four tube/stick leads (no furry four-leg)
- topic and promise: short English strings
- props: 4..12 ids from this catalog only: lid, heat_mat, hide_a, hide_b, bowl, bedding, branch, moss, thermostat, water_dish, substrate, decor
- beats: include hook, 2..4 loops, falseEnding, twist, rule (in that story order)
- total sentences across beats: about 35..50; each sentence under 16 words; showable in one shot
- facts must be checkable; no medical claims or brand names
- cues: one entry per prop that pops in; id matches a props[] id; sentenceIndex is 0-based across flattened sentences; word is a lowercase word that appears in that sentence
- aim narration length for ~105..110 seconds at ~3.5 words/sec`;

function clampInt(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
}

function asShortString(value, max, fallback = '') {
    if (typeof value !== 'string') return fallback;
    const trimmed = value.trim().replace(/\s+/g, ' ');
    if (!trimmed) return fallback;
    return trimmed.slice(0, max);
}

function asAnimal(value) {
    const a = typeof value === 'string' ? value.trim().toLowerCase() : '';
    return ANIMALS.includes(a) ? a : 'snake';
}

function asBeatKind(value, index) {
    const k = typeof value === 'string' ? value.trim() : '';
    if (BEAT_KINDS.includes(k)) return k;
    const order = ['hook', 'loop', 'loop', 'falseEnding', 'twist', 'rule'];
    return order[Math.min(index, order.length - 1)];
}

function asPropId(value) {
    const id = typeof value === 'string' ? value.trim().toLowerCase().replace(/\s+/g, '_') : '';
    return PROP_CATALOG.includes(id) ? id : null;
}

function normalizeSentence(value, index) {
    const s = asShortString(value, 120, `Sentence ${index + 1}.`);
    const words = s.split(/\s+/).filter(Boolean);
    if (words.length <= 16) return s;
    return `${words.slice(0, 16).join(' ')}.`;
}

function stubShortsBrief(animal) {
    const base = JSON.parse(JSON.stringify(STUB_SHORTS_BRIEF));
    if (animal) base.animal = asAnimal(animal);
    return base;
}

function flattenSentences(brief) {
    const out = [];
    const beats = Array.isArray(brief?.beats) ? brief.beats : [];
    for (const beat of beats) {
        const sentences = Array.isArray(beat?.sentences) ? beat.sentences : [];
        for (const s of sentences) out.push(s);
    }
    return out;
}

function normalizeCue(input, index = 0, sentenceCount = 1) {
    const row = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    const propId = asPropId(row.id) || PROP_CATALOG[index % PROP_CATALOG.length];
    const sentenceIndex = clampInt(row.sentenceIndex, 0, Math.max(0, sentenceCount - 1), 0);
    const word = asShortString(row.word, 32, propId).toLowerCase().replace(/[^a-z0-9_-]/g, '') || propId;
    return { id: propId, sentenceIndex, word };
}

function normalizeBeat(input, index = 0) {
    const row = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    const kind = asBeatKind(row.kind, index);
    const sentencesIn = Array.isArray(row.sentences) ? row.sentences : [];
    const minSentences = kind === 'loop' ? 3 : kind === 'hook' ? 2 : 1;
    const sentences = sentencesIn.map((s, i) => normalizeSentence(s, i));
    while (sentences.length < minSentences) {
        sentences.push(normalizeSentence(`Beat ${kind} line ${sentences.length + 1}.`, sentences.length));
    }
    return {
        id: asShortString(row.id, 32, kind === 'loop' ? `loop${index}` : kind),
        kind,
        sentences: sentences.slice(0, 8),
    };
}

function normalizeShortsBrief(input) {
    const base = stubShortsBrief();
    const src = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    const animal = asAnimal(src.animal);
    const propsIn = Array.isArray(src.props) ? src.props : base.props;
    const props = [];
    const seen = new Set();
    for (const p of propsIn) {
        const id = asPropId(p);
        if (!id || seen.has(id)) continue;
        seen.add(id);
        props.push(id);
        if (props.length >= 12) break;
    }
    while (props.length < 4) {
        const next = PROP_CATALOG.find((id) => !seen.has(id));
        if (!next) break;
        seen.add(next);
        props.push(next);
    }

    const beatsIn = Array.isArray(src.beats) && src.beats.length ? src.beats : base.beats;
    const beats = beatsIn.slice(0, 10).map((b, i) => normalizeBeat(b, i));
    while (beats.length < 4) {
        beats.push(normalizeBeat(base.beats[beats.length % base.beats.length], beats.length));
    }

    const flat = flattenSentences({ beats });
    const cuesIn = Array.isArray(src.cues) ? src.cues : base.cues;
    const cues = [];
    const cueSeen = new Set();
    for (let i = 0; i < cuesIn.length; i++) {
        const cue = normalizeCue(cuesIn[i], i, flat.length || 1);
        if (!props.includes(cue.id) || cueSeen.has(cue.id)) continue;
        cueSeen.add(cue.id);
        cues.push(cue);
    }
    for (const propId of props) {
        if (cueSeen.has(propId)) continue;
        const sentenceIndex = Math.min(props.indexOf(propId) + 1, Math.max(0, flat.length - 1));
        cues.push({ id: propId, sentenceIndex, word: propId.split('_')[0] });
        cueSeen.add(propId);
    }

    return {
        version: 1,
        animal,
        topic: asShortString(src.topic, 120, base.topic),
        promise: asShortString(src.promise || src.logline, 160, base.promise),
        format: {
            width: SHORTS_FORMAT.width,
            height: SHORTS_FORMAT.height,
            fps: SHORTS_FORMAT.fps,
        },
        props,
        beats,
        cues: cues.slice(0, 12),
    };
}

function validateShortsBrief(input) {
    const normalized = normalizeShortsBrief(input);
    if (normalized.props.length < 4) throw new Error('shortsBrief.props must have at least 4 items');
    if (normalized.beats.length < 4) throw new Error('shortsBrief.beats must have at least 4 items');
    return normalized;
}

function estimateWordCount(brief) {
    const b = normalizeShortsBrief(brief);
    return flattenSentences(b).join(' ').split(/\s+/).filter(Boolean).length;
}

function estimateDurationSec(brief) {
    const words = estimateWordCount(brief);
    // ~3.5 wps plus small gaps between sentences/beats
    const sec = words / 3.5 + flattenSentences(normalizeShortsBrief(brief)).length * 0.17;
    return Math.round(sec * 10) / 10;
}

function extractJsonObject(raw) {
    if (typeof raw !== 'string') throw new Error('response must be a string');
    const trimmed = raw.trim();
    const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const body = fence ? fence[1].trim() : trimmed;
    const start = body.indexOf('{');
    const end = body.lastIndexOf('}');
    if (start < 0 || end <= start) throw new Error('no JSON object found');
    return JSON.parse(body.slice(start, end + 1));
}

function parseShortsBriefResponse(raw, fallback) {
    try {
        const parsed = extractJsonObject(raw);
        return { brief: validateShortsBrief(parsed), source: 'llm' };
    } catch (error) {
        return {
            brief: validateShortsBrief(fallback || stubShortsBrief()),
            source: 'fallback',
            error: error.message || String(error),
        };
    }
}

module.exports = {
  ANIMALS,
  BEAT_KINDS,
  PROP_CATALOG,
  SHORTS_FORMAT,
  STUB_SHORTS_BRIEF,
  SHORTS_SYSTEM_PROMPT,
  stubShortsBrief,
  flattenSentences,
  normalizeCue,
  normalizeBeat,
  normalizeShortsBrief,
  validateShortsBrief,
  estimateWordCount,
  estimateDurationSec,
  extractJsonObject,
  parseShortsBriefResponse
};
