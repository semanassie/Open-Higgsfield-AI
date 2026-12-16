// Browser-side seam for map-explainer.
// Electron talks to Playwright/ffmpeg over IPC.
// The Next studio talks to the same actions on the localhost bridge.

import { isLocalAIAvailable } from './localInferenceClient.js';
import { bridgeFetch } from './localBridge.js';

function bridge(path, opts = {}) {
    return bridgeFetch(path, { ...opts, label: 'map' });
}

function desktop() {
    return isLocalAIAvailable();
}

export const map = {
    async getStatus() {
        if (desktop()) return window.localAI.map.getStatus();
        try {
            return await bridge('/v1/map/status');
        } catch (err) {
            if (err.bridgeDown) {
                return {
                    ready: false,
                    templateFound: false,
                    projectPath: '',
                    hasFilm: false,
                    playwrightReady: false,
                    desktopOnly: true,
                };
            }
            throw err;
        }
    },

    async newProject(params = {}) {
        if (desktop()) return window.localAI.map.newProject(params);
        return bridge('/v1/map/project', { json: params });
    },

    async setProject(params = {}) {
        if (desktop()) return window.localAI.map.setProject(params);
        return bridge('/v1/map/set-project', { json: params });
    },

    async getFilm() {
        if (desktop()) return window.localAI.map.getFilm();
        return bridge('/v1/map/film');
    },

    async writeFilm(params = {}) {
        if (desktop()) return window.localAI.map.writeFilm(params);
        return bridge('/v1/map/film', { json: params });
    },

    async ensurePlaywright(params = {}) {
        if (desktop()) return window.localAI.map.ensurePlaywright(params);
        return bridge('/v1/map/playwright', { json: params });
    },

    async stills(params = {}) {
        if (desktop()) return window.localAI.map.stills(params);
        return bridge('/v1/map/stills', { json: params });
    },

    async render() {
        if (desktop()) return window.localAI.map.render();
        return bridge('/v1/map/render', { method: 'POST', json: {} });
    },

    async openOutput(outPath) {
        if (desktop()) return window.localAI.map.openOutput(outPath);
        return bridge('/v1/map/open-output', { json: { outPath } });
    },

    cancel() {
        if (desktop()) {
            window.localAI.map.cancel();
            return;
        }
        bridge('/v1/map/cancel', { method: 'POST', json: {} }).catch(() => {});
    },

    watchProgress(callback) {
        if (desktop()) return () => {};
        let stopped = false;
        const tick = async () => {
            if (stopped) return;
            try {
                const data = await bridge('/v1/progress');
                if (data && data.engine === 'map') callback(data);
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
