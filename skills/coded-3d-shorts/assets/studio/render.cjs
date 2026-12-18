#!/usr/bin/env node
/**
 * Headless render: stills | render
 *   node render.cjs stills
 *   node render.cjs render [--audio audio/mix.wav] [--replace]
 */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const cp = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { once } = require('node:events');
const { ensure } = require('./ensure-vendor.cjs');

process.chdir(__dirname);

const mode = process.argv[2] || 'render';
const args = process.argv.slice(3);
const opt = (k, d) => {
  const i = args.indexOf(`--${k}`);
  return i < 0 ? d : args[i + 1] ?? d;
};

function fail(msg) {
  throw new Error(msg);
}

function ff(bin, a) {
  const r = cp.spawnSync(bin, a, { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, windowsHide: true });
  if (r.error || r.status) fail(r.error?.message || r.stderr || `${bin} failed`);
  return r.stdout;
}

function discoverChrome() {
  if (process.env.CHROME && fs.existsSync(process.env.CHROME)) return process.env.CHROME;
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  for (const key of ['ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA']) {
    const base = process.env[key];
    if (!base) continue;
    candidates.push(
      path.join(base, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    );
  }
  return candidates.find((c) => c && fs.existsSync(c)) || '';
}

async function main() {
  ensure();
  const exe = discoverChrome();
  if (!exe) fail('Install Chrome/Edge or set CHROME');
  if (!['stills', 'render', 'check'].includes(mode)) fail('Use check, stills, or render');

  const puppeteer = require('puppeteer-core');
  const browser = await puppeteer.launch({
    executablePath: exe,
    headless: true,
    args: ['--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--allow-file-access-from-files'],
  });

  fs.mkdirSync('out', { recursive: true });
  let ffproc;
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
    const htmlPath = path.join(__dirname, 'index.html');
    await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'networkidle0', timeout: 120000 });
    if (errors.length) fail(errors.join('; '));

    await page.waitForFunction(() => typeof window.renderOut === 'function', { timeout: 30000 });
    const info = await page.evaluate(() => window.getShortsInfo());
    console.log('Duration', info.duration, 'frames', info.frames, 'fps', info.fps);

    async function frameJpeg(t, quality = 0.92) {
      const dataUrl = await page.evaluate(async (tt, q) => {
        window.renderOut(tt);
        return window.getFrameJpeg(q);
      }, t, quality);
      if (errors.length) fail(errors.join('; '));
      return Buffer.from(String(dataUrl).split(',')[1], 'base64');
    }

    if (mode === 'check') {
      await frameJpeg(0);
      console.log('Ready', info.shots?.length || 0, 'shots');
      return;
    }

    if (mode === 'stills') {
      const times = (info.shots || []).map((s) => s.mid);
      if (!times.length) times.push(0, info.duration / 2);
      for (const t of times) {
        const i = Math.round(t * info.fps);
        const file = path.join('out', `still-${String(i).padStart(5, '0')}.jpg`);
        fs.writeFileSync(file, await frameJpeg(t, 0.9));
      }
      console.log('Wrote', times.length, 'stills to out/');
      return;
    }

    ff('ffmpeg', ['-version']);
    const audio = opt('audio', fs.existsSync('audio/mix.wav') ? 'audio/mix.wav' : (fs.existsSync('audio/vo.wav') ? 'audio/vo.wav' : ''));
    const name = opt('name', 'shorts-render');
    const out = path.join('out', `${name}.mp4`);
    const pending = path.join('out', `.${name}-${process.pid}.mp4`);
    if (fs.existsSync(out) && !args.includes('--replace')) fail(`${out} exists — pass --replace`);

    const fps = info.fps || 30;
    const frames = info.frames;
    const inputs = ['-f', 'mjpeg', '-framerate', String(fps), '-i', 'pipe:0'];
    const map = ['-map', '0:v:0'];
    if (audio) {
      inputs.push('-i', audio);
      map.push('-map', '1:a:0', '-c:a', 'aac', '-b:a', '192k', '-shortest');
    }

    ffproc = cp.spawn(
      'ffmpeg',
      ['-y', '-v', 'error', ...inputs, ...map, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', pending],
      { stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true },
    );
    const closed = once(ffproc, 'close');
    for (let i = 0; i < frames; i++) {
      if (ffproc.exitCode !== null) fail('ffmpeg exited early');
      const jpeg = await frameJpeg(i / fps, 0.93);
      await new Promise((res, rej) => ffproc.stdin.write(jpeg, (e) => (e ? rej(e) : res())));
      if (i % 90 === 0) console.log(i, '/', frames);
    }
    ffproc.stdin.end();
    if ((await closed)[0] !== 0) fail('ffmpeg failed');
    fs.renameSync(pending, out);
    console.log(out);
  } finally {
    if (ffproc && ffproc.exitCode === null) ffproc.kill();
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
