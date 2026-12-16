// Browser-side seam for Finn / kutzergast.
// Electron talks to Node + Chrome + ffmpeg over IPC.
// The Next studio talks to the same actions on the localhost bridge.

import { isLocalAIAvailable } from './localInferenceClient.js';
import { bridgeFetch } from './localBridge.js';

function bridge(path, opts = {}) {
    return bridgeFetch(path, { ...opts, label: 'finn' });
}

function desktop() {
    return isLocalAIAvailable();
}

export const finn = {
    async getStatus() {
        if (desktop()) return window.localAI.finn.getStatus();
        try {
            return await bridge('/v1/finn/status');
        } catch (err) {
            if (err.bridgeDown) {
                return {
                    ready: false,
                    studioFound: false,
                    projectPath: '',
                    hasEpisode: false,
                    depsReady: false,
                    desktopOnly: true,
                };
            }
            throw err;
        }
    },

    async newProject(params = {}) {
        if (desktop()) return window.localAI.finn.newProject(params);
        return bridge('/v1/finn/project', { json: params });
    },

    async setProject(params = {}) {
        if (desktop()) return window.localAI.finn.setProject(params);
        return bridge('/v1/finn/set-project', { json: params });
    },

    async getEpisode() {
        if (desktop()) return window.localAI.finn.getEpisode();
        return bridge('/v1/finn/episode');
    },

    async writeEpisode(params = {}) {
        if (desktop()) return window.localAI.finn.writeEpisode(params);
        return bridge('/v1/finn/episode', { json: params });
    },

    async ensureDeps(params = {}) {
        if (desktop()) return window.localAI.finn.ensureDeps(params);
        return bridge('/v1/finn/deps', { json: params });
    },

    async frames(params = {}) {
        if (desktop()) return window.localAI.finn.frames(params);
        return bridge('/v1/finn/frames', { json: params });
    },

    async proof(params = {}) {
        if (desktop()) return window.localAI.finn.proof(params);
        return bridge('/v1/finn/proof', { json: params });
    },

    async render(params = {}) {
        if (desktop()) return window.localAI.finn.render(params);
        return bridge('/v1/finn/render', { json: params });
    },

    async openOutput(outPath) {
        if (desktop()) return window.localAI.finn.openOutput(outPath);
        return bridge('/v1/finn/open-output', { json: { outPath } });
    },

    cancel() {
        if (desktop()) {
            window.localAI.finn.cancel();
            return;
        }
        bridge('/v1/finn/cancel', { method: 'POST', json: {} }).catch(() => {});
    },

    watchProgress(callback) {
        if (desktop()) return () => {};
        let stopped = false;
        const tick = async () => {
            if (stopped) return;
            try {
                const data = await bridge('/v1/progress');
                if (data && data.engine === 'finn') callback(data);
            } catch {
                // Bridge down: status line already explains it.
            }
        };
        const timer = setInterval(tick, 700);
        return () => {
            stopped = true;
            clearInterval(timer);
        };
    },
};
