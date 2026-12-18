/**
 * Coded 3D Shorts brief checks.
 * Run: node --test tests/shortsBrief.test.js
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import {
    ANIMALS,
    PROP_CATALOG,
    estimateDurationSec,
    estimateWordCount,
    flattenSentences,
    normalizeShortsBrief,
    parseShortsBriefResponse,
    stubShortsBrief,
    validateShortsBrief,
} from '../src/lib/shortsBrief.js';

test('stub brief is valid fill-the-set shape', () => {
    const brief = stubShortsBrief('crab');
    assert.equal(brief.animal, 'crab');
    assert.equal(brief.format.width, 1080);
    assert.equal(brief.format.height, 1920);
    assert.ok(brief.props.length >= 4);
    assert.ok(brief.beats.length >= 4);
    assert.ok(flattenSentences(brief).length >= 8);
});

test('normalize whitelists animal and props', () => {
    const brief = normalizeShortsBrief({
        animal: 'dragon',
        props: ['lid', 'not_a_prop', 'bowl', 'bowl', 'heat_mat', 'hide_a'],
        beats: [{ kind: 'hook', sentences: ['One.', 'Two.'] }],
        cues: [{ id: 'lid', sentenceIndex: 0, word: 'One' }],
    });
    assert.equal(brief.animal, 'snake');
    assert.ok(!brief.props.includes('not_a_prop'));
    assert.ok(brief.props.includes('lid'));
    assert.ok(brief.props.every((p) => PROP_CATALOG.includes(p)));
    assert.ok(ANIMALS.includes(brief.animal));
});

test('validate + estimates', () => {
    const brief = validateShortsBrief(stubShortsBrief());
    assert.ok(estimateWordCount(brief) > 40);
    assert.ok(estimateDurationSec(brief) > 20);
});

test('parseShortsBriefResponse falls back on garbage', () => {
    const parsed = parseShortsBriefResponse('not json', stubShortsBrief('fish'));
    assert.equal(parsed.source, 'fallback');
    assert.equal(parsed.brief.animal, 'fish');
});

test('parseShortsBriefResponse accepts fenced JSON', () => {
    const raw = '```json\n' + JSON.stringify(stubShortsBrief('hermit')) + '\n```';
    const parsed = parseShortsBriefResponse(raw);
    assert.equal(parsed.source, 'llm');
    assert.equal(parsed.brief.animal, 'hermit');
});
