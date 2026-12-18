#!/usr/bin/env node
/**
 * Mix voice + simple coded SFX into audio/mix.wav
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

process.chdir(__dirname);

const voPath = path.join('audio', 'vo.wav');
if (!fs.existsSync(voPath)) throw new Error('Run voice.cjs first (missing audio/vo.wav)');

const vo = JSON.parse(fs.readFileSync(path.join('data', 'vo.json'), 'utf8'));
const brief = JSON.parse(fs.readFileSync('brief.json', 'utf8'));
const duration = Number(vo.duration) || 108;

fs.mkdirSync('audio', { recursive: true });

function synthTone(outPath, freq, seconds, vol = 0.2) {
  spawnSync(
    'ffmpeg',
    [
      '-y', '-f', 'lavfi',
      '-i', `sine=frequency=${freq}:sample_rate=48000:duration=${seconds}`,
      '-af', `volume=${vol}`,
      outPath,
    ],
    { encoding: 'utf8', windowsHide: true },
  );
}

const sfxDir = path.join('audio', 'sfx');
fs.mkdirSync(sfxDir, { recursive: true });
synthTone(path.join(sfxDir, 'pop.wav'), 880, 0.08, 0.25);
synthTone(path.join(sfxDir, 'whoosh.wav'), 220, 0.18, 0.15);
synthTone(path.join(sfxDir, 'tick.wav'), 1200, 0.05, 0.2);

// Place pops on cue times derived from vo words + brief cues
const cueInputs = [];
const filterParts = ['[0:a]aformat=sample_rates=48000:channel_layouts=mono[vo]'];
let idx = 1;
for (const cue of brief.cues || []) {
  const sentence = vo.sentences?.[cue.sentenceIndex];
  if (!sentence) continue;
  const word = String(cue.word || '').toLowerCase();
  const hit = (sentence.words || []).find((w) => w.text.toLowerCase().includes(word));
  const at = hit ? hit.start : sentence.start + 0.3;
  const sfx = path.join(sfxDir, 'pop.wav');
  cueInputs.push('-i', sfx);
  filterParts.push(`[${idx}:a]adelay=${Math.round(at * 1000)}|${Math.round(at * 1000)},volume=0.35[s${idx}]`);
  idx += 1;
}

const mixPath = path.join('audio', 'mix.wav');
if (cueInputs.length === 0) {
  fs.copyFileSync(voPath, mixPath);
  console.log('No cues — copied vo.wav to mix.wav');
  process.exit(0);
}

const mixLabels = ['[vo]', ...Array.from({ length: idx - 1 }, (_, i) => `[s${i + 1}]`)].join('');
filterParts.push(`${mixLabels}amix=inputs=${idx}:duration=longest:dropout_transition=0[out]`);

const args = [
  '-y', '-i', voPath, ...cueInputs,
  '-filter_complex', filterParts.join(';'),
  '-map', '[out]', '-t', String(duration), '-ar', '48000', '-ac', '1', mixPath,
];
const r = spawnSync('ffmpeg', args, { encoding: 'utf8', windowsHide: true });
if (r.status !== 0) {
  console.warn(r.stderr || r.stdout);
  fs.copyFileSync(voPath, mixPath);
  console.warn('Mix failed — fell back to vo.wav');
} else {
  console.log('Wrote', mixPath);
}
