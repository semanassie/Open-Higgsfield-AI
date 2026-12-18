// Browser-side seam for Remotion. Desktop Electron only in this slice.

import { isLocalAIAvailable } from './localInferenceClient.js';

function desktop() {
    return isLocalAIAvailable();
}

export const remotion = {
    async getStatus() {
        if (desktop()) return window.localAI.remotion.getStatus();
        return {
            ready: false,
            found: false,
            nodeOk: false,
            depsReady: false,
            desktopOnly: true,
        };
    },

    async probe() {
        if (desktop()) return window.localAI.remotion.probe();
        return { ok: false, error: 'desktop only' };
    },

    async ensureDeps(params = {}) {
        if (desktop()) return window.localAI.remotion.ensureDeps(params);
        throw new Error('Remotion runs through the desktop app');
    },

    async still(params = {}) {
        if (desktop()) return window.localAI.remotion.still(params);
        throw new Error('Remotion runs through the desktop app');
    },

    async render(params = {}) {
        if (desktop()) return window.localAI.remotion.render(params);
        throw new Error('Remotion runs through the desktop app');
    },

    async openOutput(outPath) {
        if (desktop()) return window.localAI.remotion.openOutput(outPath);
        return outPath;
    },

    cancel() {
        if (desktop()) window.localAI.remotion.cancel();
    },
};
