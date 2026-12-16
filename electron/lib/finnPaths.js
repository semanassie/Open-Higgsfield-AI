// Pure Finn / kutzergast helpers. No Electron, no process spawn.

const path = require('path');
const fs = require('fs');

const SKILL_REL = path.join('skills', 'kutzergast');
const STUDIO_REL = path.join(SKILL_REL, 'assets', 'studio');
const EPISODE_FILE = 'episode.js';
const PRODUCTION_FILE = 'production.json';
const MIN_NODE_MAJOR = 22;
const MIN_NODE_MINOR = 12;
const DEFAULT_FILM = 'custom';
const DEFAULT_FRAME_TIMES = [2.8, 7.2, 19.7, 27.5, 37.6, 46.7];
const STUDIO_FILE_RE = /\.(js|cjs|html|json)$/i;

function defaultSkillRoot(repoRoot) {
    return path.join(repoRoot, SKILL_REL);
}

function defaultStudioRoot(repoRoot) {
    return path.join(repoRoot, STUDIO_REL);
}

function finnStorePaths(userDataPath, env = process.env) {
    const { resolveLocalAiPaths } = require('./localInferencePaths');
    const { dataDir } = resolveLocalAiPaths({ userDataPath, env });
    const root = path.join(dataDir, 'finn');
    return {
        dataDir,
        root,
        configPath: path.join(dataDir, 'finn.json'),
        projectsRoot: path.join(root, 'projects'),
    };
}

function sanitizeProjectId(value) {
    const raw = typeof value === 'string' ? value.trim() : '';
    const id = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    return id || `finn-${Date.now()}`;
}

function projectDir(projectsRoot, projectId) {
    return path.join(projectsRoot, sanitizeProjectId(projectId));
}

function assertInside(root, target) {
    const resolvedRoot = path.resolve(root);
    const resolved = path.resolve(target);
    if (resolved !== resolvedRoot && !resolved.startsWith(resolvedRoot + path.sep)) {
        throw new Error('path escapes the project directory');
    }
    return resolved;
}

function episodePath(projectPath) {
    return path.join(projectPath, EPISODE_FILE);
}

function productionPath(projectPath) {
    return path.join(projectPath, PRODUCTION_FILE);
}

function parseFrameTimes(value) {
    if (Array.isArray(value) && value.length) {
        return value.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n >= 0);
    }
    if (typeof value === 'string' && value.trim()) {
        return value.split(/[,\s]+/).map((part) => Number(part.trim())).filter((n) => Number.isFinite(n) && n >= 0);
    }
    return [...DEFAULT_FRAME_TIMES];
}

function sanitizeFilmName(value) {
    const raw = typeof value === 'string' ? value.trim() : '';
    if (!raw) return DEFAULT_FILM;
    if (!/^[a-zA-Z0-9_-]+$/.test(raw)) {
        throw new Error('Invalid film name');
    }
    return raw;
}

/**
 * Build argv for `node render.cjs <mode> <film> ...`
 * @param {{ renderScript: string, mode: 'check'|'frames'|'proof'|'render', film?: string, times?: string|number[], audio?: string, replace?: boolean, name?: string }} opts
 */
function planRenderArgs(opts = {}) {
    const renderScript = opts.renderScript;
    if (!renderScript) throw new Error('renderScript is required');
    const mode = opts.mode || 'frames';
    if (!['check', 'frames', 'proof', 'render'].includes(mode)) {
        throw new Error('mode must be check, frames, proof, or render');
    }
    const film = sanitizeFilmName(opts.film);
    const args = [renderScript, mode, film];
    if (mode === 'frames') {
        const times = parseFrameTimes(opts.times);
        if (!times.length) throw new Error('frames needs at least one timestamp');
        args.push(...times.map(String));
    }
    if ((mode === 'proof' || mode === 'render') && opts.audio) {
        args.push('--audio', String(opts.audio));
    }
    if ((mode === 'proof' || mode === 'render') && opts.name) {
        args.push('--name', String(opts.name));
    }
    if ((mode === 'proof' || mode === 'render') && opts.replace) {
        args.push('--replace');
    }
    return args;
}

function copyStudio({
    studioRoot,
    projectPath,
    existsSync = fs.existsSync,
    readdirSync = fs.readdirSync,
    copyFileSync = fs.copyFileSync,
    mkdirSync = fs.mkdirSync,
}) {
    if (!existsSync(studioRoot)) {
        throw new Error(`kutzergast studio was not found at ${studioRoot}`);
    }
    mkdirSync(projectPath, { recursive: true });
    const entries = readdirSync(studioRoot, { withFileTypes: true });
    let copied = 0;
    for (const entry of entries) {
        if (!entry.isFile()) continue;
        if (!STUDIO_FILE_RE.test(entry.name)) continue;
        copyFileSync(path.join(studioRoot, entry.name), path.join(projectPath, entry.name));
        copied += 1;
    }
    if (!copied) throw new Error('kutzergast studio copy produced no files');
    return {
        projectPath: path.resolve(projectPath),
        episodePath: episodePath(projectPath),
        productionPath: productionPath(projectPath),
        renderScript: path.join(projectPath, 'render.cjs'),
        copied,
    };
}

function depsReady(projectPath, existsSync = fs.existsSync) {
    return existsSync(path.join(projectPath, 'node_modules', 'puppeteer-core'));
}

function nodeMeetsMinimum(version = process.versions.node) {
    const m = String(version || '').match(/^(\d+)\.(\d+)/);
    if (!m) return false;
    const major = Number(m[1]);
    const minor = Number(m[2]);
    if (major > MIN_NODE_MAJOR) return true;
    if (major < MIN_NODE_MAJOR) return false;
    return minor >= MIN_NODE_MINOR;
}

function discoverChrome(env = process.env, existsSync = fs.existsSync) {
    if (typeof env.CHROME === 'string' && env.CHROME.trim() && existsSync(env.CHROME.trim())) {
        return env.CHROME.trim();
    }
    const candidates = [
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/Applications/Chromium.app/Contents/MacOS/Chromium',
        '/usr/bin/google-chrome',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
    ];
    for (const key of ['ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA']) {
        const base = env[key];
        if (!base) continue;
        candidates.push(
            path.join(base, 'Google', 'Chrome', 'Application', 'chrome.exe'),
            path.join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
        );
    }
    for (const c of candidates) {
        if (c && existsSync(c)) return c;
    }
    return '';
}

function toolOnPath(bin, spawnSyncImpl) {
    try {
        const r = spawnSyncImpl(bin, ['-version'], {
            encoding: 'utf8',
            windowsHide: true,
            shell: false,
        });
        return r.status === 0;
    } catch {
        return false;
    }
}

module.exports = {
    DEFAULT_FILM,
    DEFAULT_FRAME_TIMES,
    EPISODE_FILE,
    MIN_NODE_MAJOR,
    MIN_NODE_MINOR,
    PRODUCTION_FILE,
    SKILL_REL,
    STUDIO_REL,
    assertInside,
    copyStudio,
    defaultSkillRoot,
    defaultStudioRoot,
    depsReady,
    discoverChrome,
    episodePath,
    finnStorePaths,
    nodeMeetsMinimum,
    parseFrameTimes,
    planRenderArgs,
    productionPath,
    projectDir,
    sanitizeFilmName,
    sanitizeProjectId,
    toolOnPath,
};
