// Pure Manim props planning helpers for VFX (no MuAPI, no Electron).

export const STUB_PROPS = Object.freeze({
    version: 1,
    title: 'Open Manim',
    shapes: [
        { kind: 'circle', color: 'BLUE', label: 'A' },
        { kind: 'square', color: 'GREEN', label: 'B' },
        { kind: 'triangle', color: 'YELLOW', label: 'C' },
    ],
    endText: 'Done',
});

export const PROPS_SYSTEM_PROMPT = `You plan a simple Manim title scene as JSON only.
Return one JSON object, no markdown fences, no prose.
Schema:
{
  "version": 1,
  "title": string,
  "shapes": [{ "kind": "circle"|"square"|"triangle", "color": "BLUE"|"GREEN"|"YELLOW"|"RED"|"WHITE"|"TEAL", "label": string }],
  "endText": string
}
Rules:
- version must be 1
- shapes length 2..3
- labels ≤ 12 chars; title ≤ 48 chars; endText ≤ 40 chars
- only the listed kinds and colors`;

const ALLOWED_KINDS = new Set(['circle', 'square', 'triangle']);
const ALLOWED_COLORS = new Set(['BLUE', 'GREEN', 'YELLOW', 'RED', 'WHITE', 'TEAL']);

export function stubProps() {
    return JSON.parse(JSON.stringify(STUB_PROPS));
}

function asShortString(value, max, fallback = '') {
    if (typeof value !== 'string') return fallback;
    const trimmed = value.trim().replace(/\s+/g, ' ');
    if (!trimmed) return fallback;
    return trimmed.slice(0, max);
}

function normalizeShape(shape, index, fallbackShapes) {
    const row = shape && typeof shape === 'object' ? shape : {};
    const fallback = fallbackShapes[index % fallbackShapes.length];
    const kind = ALLOWED_KINDS.has(row.kind) ? row.kind : fallback.kind;
    const colorRaw = typeof row.color === 'string' ? row.color.trim().toUpperCase() : '';
    const color = ALLOWED_COLORS.has(colorRaw) ? colorRaw : fallback.color;
    return {
        kind,
        color,
        label: asShortString(row.label, 12, fallback.label),
    };
}

export function normalizeProps(input) {
    const base = stubProps();
    const src = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    const shapesIn = Array.isArray(src.shapes) ? src.shapes : base.shapes;
    const shapes = shapesIn.slice(0, 3).map((shape, index) => normalizeShape(shape, index, base.shapes));
    while (shapes.length < 2) {
        shapes.push({ ...base.shapes[shapes.length] });
    }
    return {
        version: 1,
        title: asShortString(src.title, 48, base.title),
        shapes,
        endText: asShortString(src.endText, 40, base.endText),
    };
}

export function validateProps(props) {
    return normalizeProps(props);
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

export function parsePropsResponse(raw, fallback) {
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
