// Pure v2 binary discovery, WSL path conversion, and launch planning.
// No Electron, no process spawn.

const path = require('path');

function pathsFor(platform) {
    return platform === 'win32' ? path.win32 : path.posix;
}

function defaultBinaryCandidates({ platform, env = {}, homedir }) {
    if (!homedir) throw new Error('homedir is required');
    const p = pathsFor(platform);
    const prefix = typeof env.PREFIX === 'string' ? env.PREFIX.trim() : '';
    if (platform === 'win32') {
        const localAppData = env.LOCALAPPDATA || p.join(homedir, 'AppData', 'Local');
        const list = [
            p.join(localAppData, 'Programs', 'v2', 'v2.exe'),
            p.join(homedir, '.local', 'bin', 'v2.exe'),
            p.join(homedir, '.local', 'bin', 'v2'),
            p.join(homedir, 'bin', 'v2.exe'),
            p.join(homedir, 'go', 'bin', 'v2.exe'),
        ];
        if (prefix) {
            list.push(p.join(prefix, 'bin', 'v2.exe'));
            list.push(p.join(prefix, 'bin', 'v2'));
        }
        return list;
    }
    const list = [
        p.join(homedir, '.local', 'bin', 'v2'),
        p.join(homedir, 'bin', 'v2'),
        p.join(homedir, 'go', 'bin', 'v2'),
        '/usr/local/bin/v2',
        '/usr/bin/v2',
        '/opt/homebrew/bin/v2',
        '/opt/v2/v2',
    ];
    if (prefix) {
        list.push(p.join(prefix, 'bin', 'v2'));
    }
    return list;
}

function missingBinaryMessage({ platform = process.platform } = {}) {
    if (platform === 'win32') {
        return 'v2 was not found. On Windows, install v2 inside WSL (`wsl -- bash -lc "curl -fsSL https://v2.video/install.sh | sh"`), set V2_BIN, or paste a binary or wsl:<distro>:/path/to/v2 spec below.';
    }
    return 'v2 was not found. Install with `curl -fsSL https://v2.video/install.sh | sh`, set V2_BIN, or paste the binary path below.';
}

function pathDirectories(env = {}, platform) {
    const raw = env.PATH || env.Path || '';
    const sep = platform === 'win32' ? ';' : ':';
    return raw.split(sep).map((entry) => entry.trim()).filter(Boolean);
}

/**
 * Parses a WSL binary spec of the form `wsl:<distro>:<bin>` or `wsl::<bin>` (default distro).
 * @param {string} value
 * @returns {{ distro: string, bin: string } | null}
 */
function parseWslSpec(value) {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    if (!trimmed.startsWith('wsl:')) return null;
    const rest = trimmed.slice(4);
    const sep = rest.indexOf(':');
    if (sep === -1) return null;
    const distro = rest.slice(0, sep).trim();
    const bin = rest.slice(sep + 1).trim();
    if (!bin) return null;
    return { distro, bin };
}

/**
 * Converts a Windows path like `C:\Users\me\clip.mp4` into `/mnt/c/Users/me/clip.mp4`.
 * Leaves POSIX paths untouched.
 * @param {string} value
 * @returns {string}
 */
function toWslPath(value) {
    if (typeof value !== 'string') return '';
    const trimmed = value.trim();
    if (!trimmed || trimmed.startsWith('/')) return trimmed;
    const match = /^([A-Za-z]):[\\/](.*)$/.exec(trimmed);
    if (!match) return trimmed.replace(/\\/g, '/');
    const drive = match[1].toLowerCase();
    const tail = match[2].replace(/\\/g, '/');
    return `/mnt/${drive}/${tail}`;
}

/**
 * Plans process invocation for native binaries and Windows WSL specs.
 * @param {{ binary: string, args: string[], cwd?: string }} params
 * @returns {{ command: string, args: string[], cwd?: string, isWsl: boolean }}
 */
function buildExecInvocation({ binary, args = [], cwd } = {}) {
    const spec = parseWslSpec(binary);
    if (!spec) {
        return { command: binary, args, cwd, isWsl: false };
    }
    const wslArgs = [];
    if (spec.distro) {
        wslArgs.push('-d', spec.distro);
    }
    if (cwd) {
        wslArgs.push('--cd', cwd);
    }
    let mappedArgs = args;
    if (args[0] === 'import') {
        mappedArgs = ['import'];
        for (let i = 1; i < args.length; i += 1) {
            const arg = args[i];
            if (arg === '--as' && i + 1 < args.length) {
                mappedArgs.push('--as', args[i + 1]);
                i += 1;
            } else if (arg.startsWith('-')) {
                mappedArgs.push(arg);
            } else {
                mappedArgs.push(toWslPath(arg));
            }
        }
    }
    wslArgs.push('--', spec.bin, ...mappedArgs);
    return { command: 'wsl.exe', args: wslArgs, cwd: undefined, isWsl: true };
}

function discoverBinary({
    platform = process.platform,
    env = process.env,
    homedir,
    savedPath = '',
    existsSync,
} = {}) {
    if (typeof existsSync !== 'function') throw new Error('existsSync is required');
    const p = pathsFor(platform);
    const names = platform === 'win32' ? ['v2.exe', 'v2'] : ['v2'];
    const saved = typeof savedPath === 'string' ? savedPath.trim() : '';
    const fromEnv = typeof env.V2_BIN === 'string' ? env.V2_BIN.trim() : '';

    if (platform === 'win32' && parseWslSpec(saved)) return saved;
    if (platform === 'win32' && parseWslSpec(fromEnv)) return fromEnv;

    const candidates = [];
    if (saved) candidates.push(saved);
    if (fromEnv) candidates.push(fromEnv);
    candidates.push(...defaultBinaryCandidates({ platform, env, homedir }));
    for (const dir of pathDirectories(env, platform)) {
        for (const name of names) {
            candidates.push(p.join(dir, name));
        }
    }
    const seen = new Set();
    for (const candidate of candidates) {
        if (!candidate || seen.has(candidate)) continue;
        seen.add(candidate);
        try {
            if (existsSync(candidate)) return p.resolve(candidate);
        } catch {
            // ignore bad candidates
        }
    }
    return '';
}

function isVersionTag(value) {
    return typeof value === 'string' && /^v\d+$/.test(value.trim());
}

module.exports = {
    buildExecInvocation,
    defaultBinaryCandidates,
    discoverBinary,
    isVersionTag,
    missingBinaryMessage,
    parseWslSpec,
    toWslPath,
};
