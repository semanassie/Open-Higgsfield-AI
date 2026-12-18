#!/usr/bin/env node
/**
 * Generate sentence VO with edge-tts (or silence fallback) + approximate word timings.
 * Reads brief.json → audio/vo.wav + data/vo.json
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

process.chdir(__dirname);

const voice = process.env.SHORTS_VOICE || 'en-US-AndrewMultilingualNeural';
const rate = process.env.SHORTS_RATE || '+25%';
const brief = JSON.parse(fs.readFileSync('brief.json', 'utf8'));

function flatten(brief) {
  const out = [];
  for (const beat of brief.beats || []) {
    for (const s of beat.sentences || []) out.push(String(s));
  }
  return out;
}

function hasEdgeTts() {
  const r = spawnSync('edge-tts', ['--version'], { encoding: 'utf8', windowsHide: true });
  return r.status === 0 || (r.stdout || r.stderr || '').length > 0;
}

function synthSentence(text, outMp3) {
  const r = spawnSync(
    'edge-tts',
    ['--voice', voice, `--rate=${rate}`, '--text', text, '--write-media', outMp3],
    { encoding: 'utf8', windowsHide: true },
  );
  if (r.status !== 0) {
    throw new Error((r.stderr || r.stdout || `edge-tts failed for: ${text}`).trim());
  }
}

function probeDuration(file) {
  const r = spawnSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file],
    { encoding: 'utf8', windowsHide: true },
  );
  const n = Number((r.stdout || '').trim());
  return Number.isFinite(n) ? n : 1.5;
}

function makeSilenceWav(seconds, outPath) {
  spawnSync(
    'ffmpeg',
    ['-y', '-f', 'lavfi', '-i', `anullsrc=r=48000:cl=mono`, '-t', String(seconds), outPath],
    { encoding: 'utf8', windowsHide: true },
  );
}

function approximateWords(sentence, start, end) {
  const parts = String(sentence).split(/\s+/).filter(Boolean);
  const span = Math.max(0.2, end - start);
  return parts.map((text, i) => {
    const a = start + (i / parts.length) * span;
    const b = start + ((i + 1) / parts.length) * span;
    return { text: text.replace(/[^\w'-]/g, ''), start: a, end: b };
  });
}

fs.mkdirSync('audio', { recursive: true });
fs.mkdirSync('data', { recursive: true });
fs.mkdirSync('audio/cache', { recursive: true });

const sentences = flatten(brief);
const useEdge = hasEdgeTts();
const gapBeat = 0.36;
const gapSentence = 0.17;
let t = 0;
const voSentences = [];
const parts = [];

for (let i = 0; i < sentences.length; i++) {
  const text = sentences[i];
  const cache = path.join('audio', 'cache', `s${String(i).padStart(3, '0')}.mp3`);
  const wav = path.join('audio', 'cache', `s${String(i).padStart(3, '0')}.wav`);
  let dur;
  if (useEdge) {
    if (!fs.existsSync(cache)) synthSentence(text, cache);
    spawnSync(
      'ffmpeg',
      ['-y', '-i', cache, '-af', 'silenceremove=start_periods=1:start_silence=0.05:start_threshold=-40dB,loudnorm=I=-17:TP=-2:LRA=9', '-ar', '48000', '-ac', '1', wav],
      { encoding: 'utf8', windowsHide: true },
    );
    dur = probeDuration(wav);
    parts.push(wav);
  } else {
    dur = Math.max(1.2, text.split(/\s+/).length / 3.5);
    makeSilenceWav(dur, wav);
    parts.push(wav);
    console.warn('edge-tts not found — using silence placeholders');
  }
  const start = t;
  const end = t + dur;
  voSentences.push({
    index: i,
    text,
    start,
    end,
    words: approximateWords(text, start, end),
  });
  t = end + gapSentence;
  // Extra gap between beats: detect by brief structure
  const flatIndex = i;
  let count = 0;
  let beatEnd = false;
  for (const beat of brief.beats || []) {
    count += (beat.sentences || []).length;
    if (flatIndex === count - 1) {
      beatEnd = true;
      break;
    }
  }
  if (beatEnd) t += gapBeat - gapSentence;
}

const listFile = path.join('audio', 'cache', 'concat.txt');
fs.writeFileSync(
  listFile,
  parts.map((p) => `file '${path.resolve(p).replace(/\\/g, '/')}'`).join('\n'),
);

const outWav = path.join('audio', 'vo.wav');
const concat = spawnSync(
  'ffmpeg',
  ['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', outWav],
  { encoding: 'utf8', windowsHide: true },
);
if (concat.status !== 0) {
  // re-encode fallback
  spawnSync(
    'ffmpeg',
    ['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-ar', '48000', '-ac', '1', outWav],
    { encoding: 'utf8', windowsHide: true },
  );
}

const duration = probeDuration(outWav) || t;
const payload = { duration, sentences: voSentences, voice: useEdge ? voice : 'silence', rate };
fs.writeFileSync(path.join('data', 'vo.json'), JSON.stringify(payload, null, 2));
fs.writeFileSync(
  path.join('data', 'vo.js'),
  `window.SHORTS_VOICE = ${JSON.stringify(payload)};\n`,
);
console.log(`Voice ready: ${duration.toFixed(2)}s, ${voSentences.length} sentences, edge=${useEdge}`);
