const fs = require('fs');

const path = 'packages/studio/src/models.js';
let src = fs.readFileSync(path, 'utf8');
const entries = JSON.parse(fs.readFileSync('tmp-nb3-entries.json', 'utf8'));

function pretty(obj) {
    return JSON.stringify(obj, null, 2).replace(/\n/g, '\n  ');
}

const names = {
    'nano-banana-3': 'Nano Banana 3',
    'nano-banana-3-cheap': 'Nano Banana 3 Cheap',
    'nano-banana-3-edit': 'Nano Banana 3 Edit',
    'nano-banana-3-edit-cheap': 'Nano Banana 3 Edit Cheap',
    'nano-banana-3-layer-decomposition': 'Nano Banana 3 Layer Decomposition',
    'nano-banana-3-segment': 'Nano Banana 3 Segment',
    'nano-banana-3-upscale': 'Nano Banana 3 Upscale',
};
for (const [id, e] of Object.entries(entries)) {
    e.name = names[id] || e.name;
    e.endpoint = id;
}

const t2iIds = ['nano-banana-3', 'nano-banana-3-cheap'];
const i2iIds = [
    'nano-banana-3-edit',
    'nano-banana-3-edit-cheap',
    'nano-banana-3-layer-decomposition',
    'nano-banana-3-segment',
    'nano-banana-3-upscale',
];

function insertAfterId(source, id, block) {
    const needle = `"id": "${id}"`;
    const i = source.indexOf(needle);
    if (i < 0) throw new Error(`missing ${id}`);
    const start = source.lastIndexOf('{', i);
    let depth = 0;
    let end = -1;
    for (let p = start; p < source.length; p++) {
        const c = source[p];
        if (c === '{') depth += 1;
        else if (c === '}') {
            depth -= 1;
            if (depth === 0) {
                end = p;
                break;
            }
        }
    }
    if (end < 0) throw new Error(`no end for ${id}`);
    let insertAt = end + 1;
    if (source[insertAt] === ',') insertAt += 1;
    return `${source.slice(0, insertAt)},\n  ${block}${source.slice(insertAt)}`;
}

const t2iBlock = t2iIds.map((id) => pretty(entries[id])).join(',\n  ');
const i2iBlock = i2iIds.map((id) => pretty(entries[id])).join(',\n  ');

if (!src.includes('"id": "nano-banana-3"')) {
    src = insertAfterId(src, 'nano-banana-2-lite', t2iBlock);
    console.log('inserted t2i');
} else {
    console.log('t2i already present');
}

if (!src.includes('"id": "nano-banana-3-edit"')) {
    src = insertAfterId(src, 'nano-banana-2-1-edit', i2iBlock);
    console.log('inserted i2i');
} else {
    console.log('i2i already present');
}

src = src.replace(
    /synced from GET https:\/\/api\.muapi\.ai\/api\/v1\/models on [0-9-]+/,
    'synced from GET https://api.muapi.ai/api/v1/models on 2026-12-12 (nano-banana-3 family)',
);

fs.writeFileSync(path, src);
console.log('models.js bytes', src.length);
console.log('has nb3', src.includes('"id": "nano-banana-3"'));
console.log('has nb3-edit', src.includes('"id": "nano-banana-3-edit"'));
