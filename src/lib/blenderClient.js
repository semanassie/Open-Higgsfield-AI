// Browser-side seam for Blender.
// Electron talks to the official binary over IPC.
// The Next studio talks to the same actions on the localhost bridge.

import { isLocalAIAvailable } from './localInferenceClient.js';
import { bridgeFetch } from './localBridge.js';

function bridge(path, opts = {}) {
    return bridgeFetch(path, { ...opts, label: 'Blender' });
}

function desktop() {
    return isLocalAIAvailable();
}

export const blender = {
    async getStatus() {
        if (desktop()) return window.localAI.blender.getStatus();
        try {
            return await bridge('/v1/blender/status');
        } catch (err) {
            if (err.bridgeDown) return { found: false, binaryPath: '', desktopOnly: true, settings: null };
            throw err;
        }
    },

    async setBinaryPath(binaryPath) {
        if (desktop()) return window.localAI.blender.setBinaryPath(binaryPath);
        return bridge('/v1/blender/binary', { json: { binaryPath } });
    },

    async getSettings() {
        if (desktop()) return window.localAI.blender.getSettings();
        return bridge('/v1/blender/settings');
    },

    async setSettings(settings) {
        if (desktop()) return window.localAI.blender.setSettings(settings);
        return bridge('/v1/blender/settings', { json: settings });
    },

    async probe() {
        if (desktop()) return window.localAI.blender.probe();
        return bridge('/v1/blender/probe', { method: 'POST', json: {} });
    },

    async build(params = {}) {
        if (desktop()) return window.localAI.blender.build(params);
        return bridge('/v1/blender/build', { json: params });
    },

    async render(params = {}) {
        if (desktop()) return window.localAI.blender.render(params);
        return bridge('/v1/blender/render', { json: params });
    },

    async newEpisode(params = {}) {
        if (desktop()) return window.localAI.blender.newEpisode(params);
        return bridge('/v1/blender/episode', { json: params });
    },

    async ecomBuild(params = {}) {
        if (desktop()) return window.localAI.blender.ecomBuild(params);
        return bridge('/v1/blender/ecom-build', { json: params });
    },

    cancel() {
        if (desktop()) {
            window.localAI.blender.cancel();
            return;
        }
        bridge('/v1/blender/cancel', { method: 'POST', json: {} }).catch(() => {});
    },

    async runpodStatus() {
        if (desktop()) return window.localAI.blender.runpodStatus();
        try {
            return await bridge('/v1/blender/runpod/status');
        } catch (err) {
            if (err.bridgeDown) {
                return {
                    encryptionAvailable: false,
                    hasKey: false,
                    publicKey: '',
                    billingUrl: 'https://console.runpod.io/user/billing',
                    desktopOnly: true,
                };
            }
            throw err;
        }
    },

    async setRunpodKey(apiKey) {
        if (desktop()) return window.localAI.blender.setRunpodKey(apiKey);
        return bridge('/v1/blender/runpod/key', { json: { apiKey } });
    },

    async runpodQuote() {
        if (desktop()) return window.localAI.blender.runpodQuote();
        return bridge('/v1/blender/runpod/quote');
    },

    async openRunpodBilling() {
        if (desktop()) return window.localAI.blender.openRunpodBilling();
        return bridge('/v1/blender/runpod/billing', { method: 'POST', json: {} });
    },

    watchProgress(callback) {
        if (desktop()) return () => {};
        let stopped = false;
        const tick = async () => {
            if (stopped) return;
            try {
                const data = await bridge('/v1/progress');
                if (data && data.engine === 'blender') callback(data);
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
