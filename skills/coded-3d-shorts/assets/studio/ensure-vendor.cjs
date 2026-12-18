#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');

process.chdir(__dirname);

const destDir = path.join(__dirname, 'vendor');
const dest = path.join(destDir, 'three.min.js');
const candidates = [
  path.join(__dirname, 'node_modules', 'three', 'build', 'three.min.js'),
  path.join(__dirname, 'node_modules', 'three', 'build', 'three.cjs'),
];

function ensure() {
  fs.mkdirSync(destDir, { recursive: true });
  if (fs.existsSync(dest) && fs.statSync(dest).size > 1000) return dest;
  for (const src of candidates) {
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
      return dest;
    }
  }
  throw new Error('three.min.js missing — run npm ci in the studio folder first');
}

if (require.main === module) {
  console.log(ensure());
}

module.exports = { ensure };
