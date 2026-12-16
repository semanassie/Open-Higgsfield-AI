// Shared localhost bridge for vork / Blender / v2 / map (launch.bat → :3011).

export const BRIDGE_URL = 'http://127.0.0.1:3011';

/**
 * @param {string} path
 * @param {{
 *   method?: string,
 *   json?: unknown,
 *   file?: Blob | ArrayBuffer | Uint8Array | File,
 *   filename?: string,
 *   label?: string,
 * }} [opts]
 */
export async function bridgeFetch(path, opts = {}) {
    const label = opts.label || 'bridge';
    /** @type {RequestInit} */
    const init = { method: opts.method || 'GET' };
    if (opts.file) {
        init.method = 'POST';
        init.body = opts.file;
        init.headers = { 'X-Filename': opts.filename || 'model.glb' };
    } else if (opts.json !== undefined) {
        init.method = opts.method === 'GET' || !opts.method ? 'POST' : opts.method;
        init.headers = { 'Content-Type': 'application/json' };
        init.body = JSON.stringify(opts.json);
    }
    let response;
    try {
        response = await fetch(`${BRIDGE_URL}${path}`, init);
    } catch {
        const error = new Error('Local studio bridge is not running. Start launch.bat.');
        error.bridgeDown = true;
        throw error;
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.error || `${label} bridge failed (${response.status})`);
    }
    return data;
}
