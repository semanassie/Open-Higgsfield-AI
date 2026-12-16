// Browser-side seam for Three.js recording export.

import { isLocalAIAvailable } from './localInferenceClient.js';

function desktop() {
    return isLocalAIAvailable();
}

export const threeExport = {
    async getStatus() {
        if (desktop()) return window.localAI.three.getStatus();
        return { ready: false, ffmpegOk: false, desktopOnly: true };
    },

    async saveRecording(params = {}) {
        if (desktop()) return window.localAI.three.saveRecording(params);
        throw new Error('Three.js export runs through the desktop app');
    },

    async openOutput(outPath) {
        if (desktop()) return window.localAI.three.openOutput(outPath);
        return outPath;
    },
};
