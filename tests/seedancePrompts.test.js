/**
 * Seedance prompt catalog checks.
 * Run: node --test tests/seedancePrompts.test.js
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
    SEEDANCE_PROMPTS,
    getPromptById,
    listCategories,
    nearestDurationOption,
    normalizeCategory,
    searchPrompts,
} from '../src/lib/seedancePrompts.js';
import {
    parseDurationSec,
    parseSeedancePromptsMarkdown,
} from '../scripts/import-seedance-prompts.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('catalog has ≥120 unique prompts with bodies', () => {
    assert.ok(SEEDANCE_PROMPTS.length >= 120, `got ${SEEDANCE_PROMPTS.length}`);
    const ids = new Set();
    for (const p of SEEDANCE_PROMPTS) {
        assert.ok(p.id.startsWith('prompt-'), p.id);
        assert.ok(!ids.has(p.id), `duplicate ${p.id}`);
        ids.add(p.id);
        assert.ok(typeof p.title === 'string' && p.title.length > 0);
        assert.ok(typeof p.prompt === 'string' && p.prompt.trim().length > 20);
        assert.ok(typeof p.category === 'string' && p.category.length > 0);
    }
});

test('normalizeCategory decodes entities', () => {
    assert.equal(normalizeCategory('Native Audio &amp; Dialogue'), 'Native Audio & Dialogue');
    assert.equal(listCategories().includes('Native Audio & Dialogue'), true);
});

test('searchPrompts filters by category and query', () => {
    const cinematic = searchPrompts({ category: 'Cinematic Film' });
    assert.ok(cinematic.length > 5);
    assert.ok(cinematic.every((p) => p.category === 'Cinematic Film'));

    const steampunk = searchPrompts({ query: 'steampunk' });
    assert.ok(steampunk.some((p) => p.id.includes('steampunk')));
    assert.ok(getPromptById(steampunk[0].id));
});

test('nearestDurationOption picks closest value', () => {
    assert.equal(nearestDurationOption(12, [5, 10, 15]), 10);
    assert.equal(nearestDurationOption(null, [5, 10]), null);
});

test('import parser rebuilds catalog from vendored markdown', () => {
    const mdPath = path.join(root, 'data', 'seedance-prompts.md');
    assert.equal(fs.existsSync(mdPath), true);
    const parsed = parseSeedancePromptsMarkdown(fs.readFileSync(mdPath, 'utf8'));
    assert.equal(parsed.length, SEEDANCE_PROMPTS.length);
    assert.equal(parseDurationSec('8-12s'), 10);
    assert.equal(parseDurationSec('30s'), 30);
});
