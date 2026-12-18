#!/usr/bin/env node
/** Contact-sheet helper — delegates to render.cjs stills */
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const root = path.join(__dirname, '..');
const r = spawnSync(process.execPath, [path.join(root, 'render.cjs'), 'stills'], {
  cwd: root,
  stdio: 'inherit',
  windowsHide: true,
});
process.exit(r.status || 0);
