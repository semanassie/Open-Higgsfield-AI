// Pure map-explainer helpers. No Electron, no process spawn.

const path = require('path');
const fs = require('fs');

const TEMPLATE_REL = path.join('skills', 'map-explainer', 'assets', 'template');
const FILM_FILE = 'film.js';
const DEFAULT_STILLS = [2, 10, 17, 23, 28];

function defaultTemplateRoot(repoRoot) {
    return path.join(repoRoot, TEMPLATE_REL);
}

function mapStorePaths(userDataPath, env = process.env) {
    const { resolveLocalAiPaths } = require('./localInferencePaths');
    const { dataDir } = resolveLocalAiPaths({ userDataPath, env });
    const root = path.join(dataDir, 'maps');
    return {
        dataDir,
        root,
        configPath: path.join(dataDir, 'maps.json'),
        projectsRoot: path.join(root, 'projects'),
    };
}

function sanitizeProjectId(value) {
    const raw = typeof value === 'string' ? value.trim() : '';
    const id = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    return id || `map-${Date.now()}`;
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

function filmPath(projectPath) {
    return path.join(projectPath, FILM_FILE);
}

function parseStillTimes(value) {
    if (Array.isArray(value) && value.length) {
        return value.map((n) => Number(n)).filter((n) => Number.isFinite(n) && n >= 0);
    }
    if (typeof value === 'string' && value.trim()) {
        return value.split(',').map((part) => Number(part.trim())).filter((n) => Number.isFinite(n) && n >= 0);
    }
    return [...DEFAULT_STILLS];
}

function planNodeArgs({ renderScript, mode = 'stills', stills } = {}) {
    if (!renderScript) throw new Error('renderScript is required');
    const args = [renderScript];
    if (mode === 'full') return args;
    const times = parseStillTimes(stills);
    if (!times.length) throw new Error('stills needs at least one timestamp');
    args.push('--stills', times.join(','));
    return args;
}

function copyTemplate({ templateRoot, projectPath, existsSync = fs.existsSync, cpSync = fs.cpSync, mkdirSync = fs.mkdirSync }) {
    if (!existsSync(templateRoot)) {
        throw new Error(`map-explainer template was not found at ${templateRoot}`);
    }
    mkdirSync(projectPath, { recursive: true });
    cpSync(templateRoot, projectPath, {
        recursive: true,
        filter: (src) => {
            const base = path.basename(src);
            return base !== 'node_modules' && base !== 'out';
        },
    });
    return {
        projectPath: path.resolve(projectPath),
        filmPath: filmPath(projectPath),
        renderScript: path.join(projectPath, 'render.cjs'),
    };
}

function playwrightReady(projectPath, existsSync = fs.existsSync) {
    return existsSync(path.join(projectPath, 'node_modules', 'playwright'));
}

module.exports = {
    DEFAULT_STILLS,
    FILM_FILE,
    TEMPLATE_REL,
    assertInside,
    copyTemplate,
    defaultTemplateRoot,
    filmPath,
    mapStorePaths,
    parseStillTimes,
    planNodeArgs,
    playwrightReady,
    projectDir,
    sanitizeProjectId,
};
