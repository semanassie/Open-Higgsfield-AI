// Pure Remotion explainer props helpers (no Electron, no spawn).

const STUB_PROPS = Object.freeze({
    version: 1,
    title: 'Open Explainer',
    cards: [
        { heading: 'Idea', body: 'Describe the topic in one short line.' },
        { heading: 'Steps', body: 'Break the story into three clear beats.' },
        { heading: 'Payoff', body: 'End with one memorable takeaway.' },
    ],
    endText: 'Thanks for watching',
    durationInFrames: 150,
    fps: 30,
    width: 1080,
    height: 1920,
});

const PROPS_SYSTEM_PROMPT = `You plan a vertical Remotion explainer as JSON only.
Return one JSON object, no markdown fences, no prose.
Schema:
{
  "version": 1,
  "title": string,
  "cards": [{ "heading": string, "body": string }],
  "endText": string,
  "durationInFrames": number,
  "fps": 30,
  "width": 1080,
  "height": 1920
}
Rules:
- version must be 1
- cards length 3..6
- keep every string short (heading ≤ 40 chars, body ≤ 120 chars)
- typography: one readable sans line per card; product-centered wording
- durationInFrames between 90 and 300
- fps must be 30; width 1080; height 1920`;

function stubProps() {
    return JSON.parse(JSON.stringify(STUB_PROPS));
}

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

function normalizeProps(input) {
    const base = stubProps();
    const src = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    const cardsIn = Array.isArray(src.cards) ? src.cards : base.cards;
    const cards = cardsIn
        .slice(0, 6)
        .map((card, index) => {
            const row = card && typeof card === 'object' ? card : {};
            return {
                heading: asShortString(row.heading, 40, base.cards[index % base.cards.length].heading),
                body: asShortString(row.body, 120, base.cards[index % base.cards.length].body),
            };
        })
        .filter((card) => card.heading || card.body);

    while (cards.length < 3) {
        cards.push({ ...base.cards[cards.length % base.cards.length] });
    }

    return {
        version: 1,
        title: asShortString(src.title, 60, base.title),
        cards,
        endText: asShortString(src.endText, 60, base.endText),
        durationInFrames: clampInt(src.durationInFrames, 90, 300, base.durationInFrames),
        fps: 30,
        width: 1080,
        height: 1920,
    };
}

function validateProps(props) {
    const normalized = normalizeProps(props);
    if (normalized.cards.length < 3 || normalized.cards.length > 6) {
        throw new Error('props.cards must have 3..6 items');
    }
    return normalized;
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

function parsePropsResponse(raw, fallback) {
    try {
        const parsed = extractJsonObject(raw);
        return { props: validateProps(parsed), source: 'llm' };
    } catch (error) {
        return {
            props: validateProps(fallback || stubProps()),
            source: 'fallback',
            error: error.message || String(error),
        };
    }
}

function planRenderArgs({ entryFile, compositionId, outPath, propsPath }) {
    return [
        'render',
        entryFile,
        compositionId,
        outPath,
        `--props=${propsPath}`,
    ];
}

module.exports = {
    STUB_PROPS,
    PROPS_SYSTEM_PROMPT,
    stubProps,
    normalizeProps,
    validateProps,
    parsePropsResponse,
    planRenderArgs,
};
