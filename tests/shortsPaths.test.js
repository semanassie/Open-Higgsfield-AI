/**
 * coded-3d-shorts path helpers.
 * Run: node --test tests/shortsPaths.test.js
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const {
    assertInside,
    briefPath,
    copyStudioRecursive,
    defaultStudioRoot,
    depsReady,
    sanitizeProjectId,
} = require('../electron/lib/shortsPaths.js');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('sanitizeProjectId strips unsafe chars', () => {
    assert.equal(sanitizeProjectId('ok_id-1'), 'ok_id-1');
    assert.match(sanitizeProjectId('../evil'), /evil|shorts-/);
});

test('assertInside blocks escape', () => {
    const base = path.join(os.tmpdir(), 'shorts-safe');
    assert.throws(() => assertInside(base, path.join(base, '..', 'outside')));
    assert.equal(assertInside(base, path.join(base, 'brief.json')), path.resolve(base, 'brief.json'));
});

test('copyStudioRecursive copies nested studio files', () => {
    const studioRoot = defaultStudioRoot(root);
    assert.equal(fs.existsSync(studioRoot), true);
    const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'shorts-copy-'));
    const result = copyStudioRecursive({ studioRoot, projectPath: dest });
    assert.ok(result.copied > 5);
    assert.equal(fs.existsSync(briefPath(dest)), true);
    assert.equal(fs.existsSync(path.join(dest, 'render.cjs')), true);
    assert.equal(fs.existsSync(path.join(dest, 'src', 'core.js')), true);
    assert.equal(depsReady(dest), false);
});
