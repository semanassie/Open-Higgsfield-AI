// Pure ecom episode helpers (no Electron spawn).

const fs = require('fs');
const path = require('path');

const ECOM_SKILL_REL = path.join('skills', 'ecom-product-skit', 'assets');
const STORY_SKILL_REL = path.join('skills', 'story-shorts-3d');
const EPISODE_TYPES = Object.freeze(['generic', 'story', 'ecom']);

function defaultEcomAssetsRoot(repoRoot) {
    return path.join(repoRoot, ECOM_SKILL_REL);
}

function defaultStorySkillRoot(repoRoot) {
    return path.join(repoRoot, STORY_SKILL_REL);
}

function sanitizeEpisodeId(value, prefix = 'ep') {
    const raw = typeof value === 'string' ? value.trim() : '';
    const id = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    return id || `${prefix}-${Date.now()}`;
}

function normalizeEpisodeType(value) {
    const raw = typeof value === 'string' ? value.trim().toLowerCase() : 'generic';
    return EPISODE_TYPES.includes(raw) ? raw : 'generic';
}

/**
 * Validate ecom episode.json shape. Throws on hard errors.
 * @param {unknown} data
 */
function validateEcomEpisode(data) {
    if (!data || typeof data !== 'object') {
        throw new Error('episode.json must be an object');
    }
    if (data.type !== 'ecom') {
        throw new Error("episode.type must be 'ecom'");
    }
    if (!Array.isArray(data.frame) || data.frame.length !== 2) {
        throw new Error('episode.frame must be [width, height]');
    }
    const [w, h] = data.frame.map(Number);
    if (!Number.isFinite(w) || !Number.isFinite(h) || w < 64 || h < 64) {
        throw new Error('episode.frame sizes are invalid');
    }
    if (!Array.isArray(data.shots) || data.shots.length < 4) {
        throw new Error('episode needs at least 4 shots');
    }
    for (const shot of data.shots) {
        if (!shot || typeof shot !== 'object') throw new Error('invalid shot');
        if (!Number.isFinite(Number(shot.start)) || !Number.isFinite(Number(shot.end))) {
            throw new Error('each shot needs numeric start/end');
        }
    }
    const total = Number(data.totalFrames);
    if (!Number.isFinite(total) || total < 1) {
        throw new Error('episode.totalFrames must be a positive number');
    }
    return data;
}

function readEcomEpisodeFile(filePath) {
    const raw = fs.readFileSync(filePath, 'utf8');
    return validateEcomEpisode(JSON.parse(raw));
}

function copyEcomTemplate({
    assetsRoot,
    projectPath,
    existsSync = fs.existsSync,
    mkdirSync = fs.mkdirSync,
    copyFileSync = fs.copyFileSync,
    writeFileSync = fs.writeFileSync,
}) {
    if (!existsSync(assetsRoot)) {
        throw new Error(`ecom assets were not found at ${assetsRoot}`);
    }
    mkdirSync(projectPath, { recursive: true });
    mkdirSync(path.join(projectPath, 'assets'), { recursive: true });
    const episodeSrc = path.join(assetsRoot, 'episode.json');
    const buildSrc = path.join(assetsRoot, 'build.py');
    if (!existsSync(episodeSrc) || !existsSync(buildSrc)) {
        throw new Error('ecom template is missing episode.json or build.py');
    }
    const episodeDest = path.join(projectPath, 'episode.json');
    const buildDest = path.join(projectPath, 'build.py');
    copyFileSync(episodeSrc, episodeDest);
    copyFileSync(buildSrc, buildDest);
    // Placeholder note files so product paths are obvious.
    writeFileSync(
        path.join(projectPath, 'assets', 'README.txt'),
        'Place product.png and logo.png here (or update episode.json paths).\n',
        'utf8',
    );
    return {
        projectPath: path.resolve(projectPath),
        episodePath: episodeDest,
        buildPath: buildDest,
        type: 'ecom',
    };
}

function copyStorySeed({
    projectPath,
    mkdirSync = fs.mkdirSync,
    writeFileSync = fs.writeFileSync,
}) {
    mkdirSync(projectPath, { recursive: true });
    const shotPath = path.join(projectPath, 'shot.json');
    const seed = {
        id: 'story-seed',
        type: 'story',
        title: 'Untitled story short',
        frame: [1080, 1920],
        fps: 30,
        notes: 'Approve script before building. Preview hardest acting beat (~10s) before full render.',
        intake: {
            story: '',
            durationSec: 95,
            narration: 'tts-or-upload',
        },
    };
    writeFileSync(shotPath, `${JSON.stringify(seed, null, 2)}\n`, 'utf8');
    writeFileSync(
        path.join(projectPath, 'README.txt'),
        'Story short seed. Follow skills/story-shorts-3d/SKILL.md. Use VFX Confirm for preview then full.\n',
        'utf8',
    );
    return {
        projectPath: path.resolve(projectPath),
        shotPath,
        type: 'story',
    };
}

function planEcomBuildArgs({ blenderBin, buildScript, episodePath, blendOut }) {
    if (!blenderBin) throw new Error('blender binary is required');
    if (!buildScript) throw new Error('build.py path is required');
    if (!episodePath) throw new Error('episode.json path is required');
    if (!blendOut) throw new Error('blend output path is required');
    return [
        '-b',
        '-P',
        buildScript,
        '--',
        '--episode',
        episodePath,
        '--out',
        blendOut,
    ];
}

module.exports = {
    EPISODE_TYPES,
    ECOM_SKILL_REL,
    STORY_SKILL_REL,
    copyEcomTemplate,
    copyStorySeed,
    defaultEcomAssetsRoot,
    defaultStorySkillRoot,
    normalizeEpisodeType,
    planEcomBuildArgs,
    readEcomEpisodeFile,
    sanitizeEpisodeId,
    validateEcomEpisode,
};
