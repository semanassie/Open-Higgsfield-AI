// Pure Three.js scene planning helpers for VFX (no MuAPI, no Electron).

export const STUB_SCENE = Object.freeze({
    version: 1,
    durationSec: 4,
    background: '#0b1220',
    camera: { position: [2.4, 1.8, 3.2], lookAt: [0, 0.4, 0] },
    meshes: [
        { kind: 'box', color: '#4fd1c5', position: [0, 0.5, 0], rotationSpeed: [0.2, 0.6, 0.1] },
        { kind: 'sphere', color: '#f6ad55', position: [-1.2, 0.4, 0.2], rotationSpeed: [0.1, 0.3, 0] },
        { kind: 'torus', color: '#90cdf4', position: [1.2, 0.5, -0.2], rotationSpeed: [0.4, 0.2, 0.1] },
    ],
});

export const SCENE_SYSTEM_PROMPT = `You plan a simple Three.js preview scene as JSON only.
Return one JSON object, no markdown fences, no prose.
Schema:
{
  "version": 1,
  "durationSec": number,
  "background": "#rrggbb",
  "camera": { "position": [x,y,z], "lookAt": [x,y,z] },
  "meshes": [{ "kind": "box"|"sphere"|"torus", "color": "#rrggbb", "position": [x,y,z], "rotationSpeed": [x,y,z] }]
}
Rules:
- version must be 1
- meshes length 1..5
- durationSec between 2 and 12
- only box, sphere, torus
- colors are hex strings`;

const ALLOWED_KINDS = new Set(['box', 'sphere', 'torus']);

export function stubScene() {
    return JSON.parse(JSON.stringify(STUB_SCENE));
}

function clampNumber(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
}

function asVec3(value, fallback) {
    if (!Array.isArray(value) || value.length < 3) return fallback.slice();
    return [
        clampNumber(value[0], -20, 20, fallback[0]),
        clampNumber(value[1], -20, 20, fallback[1]),
        clampNumber(value[2], -20, 20, fallback[2]),
    ];
}

function asHex(value, fallback) {
    if (typeof value !== 'string') return fallback;
    const trimmed = value.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
    return fallback;
}

export function normalizeScene(input) {
    const base = stubScene();
    const src = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    const meshesIn = Array.isArray(src.meshes) ? src.meshes : base.meshes;
    const meshes = meshesIn.slice(0, 5).map((mesh, index) => {
        const row = mesh && typeof mesh === 'object' ? mesh : {};
        const fallback = base.meshes[index % base.meshes.length];
        const kind = ALLOWED_KINDS.has(row.kind) ? row.kind : fallback.kind;
        return {
            kind,
            color: asHex(row.color, fallback.color),
            position: asVec3(row.position, fallback.position),
            rotationSpeed: asVec3(row.rotationSpeed, fallback.rotationSpeed),
        };
    });
    if (!meshes.length) meshes.push({ ...base.meshes[0] });

    const cameraSrc = src.camera && typeof src.camera === 'object' ? src.camera : {};
    return {
        version: 1,
        durationSec: clampNumber(src.durationSec, 2, 12, base.durationSec),
        background: asHex(src.background, base.background),
        camera: {
            position: asVec3(cameraSrc.position, base.camera.position),
            lookAt: asVec3(cameraSrc.lookAt, base.camera.lookAt),
        },
        meshes,
    };
}

export function validateScene(scene) {
    return normalizeScene(scene);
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

export function parseSceneResponse(raw, fallback) {
    try {
        const parsed = extractJsonObject(raw);
        return { scene: validateScene(parsed), source: 'llm' };
    } catch (error) {
        return {
            scene: validateScene(fallback || stubScene()),
            source: 'fallback',
            error: error.message || String(error),
        };
    }
}
