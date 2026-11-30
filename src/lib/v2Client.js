// Browser-side seam for v2 video version control.
// Electron talks to the official CLI over IPC.
// The Next studio talks to the same actions on the localhost bridge.

import { isLocalAIAvailable } from './localInferenceClient.js';
import { bridgeFetch } from './localBridge.js';

function bridge(path, opts = {}) {
    return bridgeFetch(path, { ...opts, label: 'v2' });
}

function desktop() {
    return isLocalAIAvailable();
}

export const v2 = {
    async getStatus() {
        if (desktop()) return window.localAI.v2.getStatus();
        try {
            return await bridge('/v1/v2/status');
        } catch (err) {
            if (err.bridgeDown) {
                return {
                    found: false,
                    binaryPath: '',
                    projectPath: '',
                    initialized: false,
                    desktopOnly: true,
                };
            }
            throw err;
        }
    },

    async setBinaryPath(binaryPath) {
        if (desktop()) return window.localAI.v2.setBinaryPath(binaryPath);
        return bridge('/v1/v2/binary', { json: { binaryPath } });
    },

    async setProjectPath(projectPath) {
        if (desktop()) return window.localAI.v2.setProjectPath(projectPath);
        return bridge('/v1/v2/project', { json: { projectPath } });
    },

    async pickProject() {
        if (desktop()) return window.localAI.v2.pickProject();
        throw new Error('Pick a project folder in the desktop app, or POST /v1/v2/project with projectPath.');
    },

    async probe() {
        if (desktop()) return window.localAI.v2.probe();
        return bridge('/v1/v2/probe', { method: 'POST', json: {} });
    },

    async init() {
        if (desktop()) return window.localAI.v2.init();
        return bridge('/v1/v2/init', { method: 'POST', json: {} });
    },

    async log() {
        if (desktop()) return window.localAI.v2.log();
        return bridge('/v1/v2/log', { method: 'POST', json: {} });
    },

    async save(params = {}) {
        if (desktop()) return window.localAI.v2.save(params);
        return bridge('/v1/v2/save', { json: params });
    },

    async restore(version) {
        if (desktop()) return window.localAI.v2.restore(version);
        return bridge('/v1/v2/restore', { json: { version } });
    },

    async importFiles(params = {}) {
        if (desktop()) return window.localAI.v2.importFiles(params);
        return bridge('/v1/v2/import', { json: params });
    },

    async diff() {
        if (desktop()) return window.localAI.v2.diff();
        return bridge('/v1/v2/diff', { method: 'POST', json: {} });
    },

    async push() {
        if (desktop()) return window.localAI.v2.push();
        return bridge('/v1/v2/push', { method: 'POST', json: {} });
    },

    cancel() {
        if (desktop()) {
            window.localAI.v2.cancel();
            return;
        }
        bridge('/v1/v2/cancel', { method: 'POST', json: {} }).catch(() => {});
    },

    watchProgress(callback) {
        if (desktop()) return () => {};
        let stopped = false;
        const tick = async () => {
            if (stopped) return;
            try {
                const data = await bridge('/v1/progress');
                if (data && data.engine === 'v2') callback(data);
            } catch {
                // Bridge down: the status line already explains it.
            }
        };
        const timer = setInterval(tick, 700);
        return () => {
            stopped = true;
            clearInterval(timer);
        };
    },
};
