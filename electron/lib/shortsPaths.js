// Pure coded-3d-shorts helpers. No Electron, no process spawn.

const path = require('path');
const fs = require('fs');

const SKILL_REL = path.join('skills', 'coded-3d-shorts');
const STUDIO_REL = path.join(SKILL_REL, 'assets', 'studio');
const BRIEF_FILE = 'brief.json';
const MIN_NODE_MAJOR = 18;
const STUDIO_FILE_RE = /\.(js|cjs|html|json|css|md)$/i;

function defaultSkillRoot(repoRoot) {
    return path.join(repoRoot, SKILL_REL);
}

function defaultStudioRoot(repoRoot) {
    return path.join(repoRoot, STUDIO_REL);
}

function shortsStorePaths(userDataPath, env = process.env) {
    const { resolveLocalAiPaths } = require('./localInferencePaths');
    const { dataDir } = resolveLocalAiPaths({ userDataPath, env });
    const root = path.join(dataDir, 'coded-3d-shorts');
    return {
        dataDir,
        root,
        configPath: path.join(dataDir, 'coded-3d-shorts.json'),
        projectsRoot: path.join(root, 'projects'),
    };
}

function sanitizeProjectId(value) {
    const raw = typeof value === 'string' ? value.trim() : '';
    const id = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    return id || `shorts-${Date.now()}`;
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

function briefPath(projectPath) {
    return path.join(projectPath, BRIEF_FILE);
}

function copyStudioRecursive({
    studioRoot,
    projectPath,
    existsSync = fs.existsSync,
    readdirSync = fs.readdirSync,
    copyFileSync = fs.copyFileSync,
    mkdirSync = fs.mkdirSync,
    statSync = fs.statSync,
}) {
    if (!existsSync(studioRoot)) {
        throw new Error(`coded-3d-shorts studio was not found at ${studioRoot}`);
    }
    mkdirSync(projectPath, { recursive: true });
    let copied = 0;

    function walk(srcDir, destDir) {
        mkdirSync(destDir, { recursive: true });
        const entries = readdirSync(srcDir, { withFileTypes: true });
        for (const entry of entries) {
            if (entry.name === 'node_modules' || entry.name === 'out' || entry.name === 'audio') continue;
            const src = path.join(srcDir, entry.name);
            const dest = path.join(destDir, entry.name);
            if (entry.isDirectory()) {
                walk(src, dest);
                continue;
            }
            if (!entry.isFile()) continue;
            if (!STUDIO_FILE_RE.test(entry.name) && entry.name !== 'package-lock.json') continue;
            copyFileSync(src, dest);
            copied += 1;
        }
    }

    walk(studioRoot, projectPath);
    if (!copied) throw new Error('coded-3d-shorts studio copy produced no files');
    return {
        projectPath: path.resolve(projectPath),
        briefPath: briefPath(projectPath),
        renderScript: path.join(projectPath, 'render.cjs'),
        voiceScript: path.join(projectPath, 'voice.cjs'),
        mixScript: path.join(projectPath, 'make-audio.cjs'),
        copied,
    };
}

function depsReady(projectPath, existsSync = fs.existsSync) {
    return existsSync(path.join(projectPath, 'node_modules', 'puppeteer-core'))
        && existsSync(path.join(projectPath, 'node_modules', 'three'));
}

function nodeMeetsMinimum(version = process.versions.node) {
    const m = String(version || '').match(/^(\d+)/);
    if (!m) return false;
    return Number(m[1]) >= MIN_NODE_MAJOR;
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
    BRIEF_FILE,
    MIN_NODE_MAJOR,
    SKILL_REL,
    STUDIO_REL,
    assertInside,
    briefPath,
    copyStudioRecursive,
    defaultSkillRoot,
    defaultStudioRoot,
    depsReady,
    discoverChrome,
    nodeMeetsMinimum,
    projectDir,
    sanitizeProjectId,
    shortsStorePaths,
    toolOnPath,
};
