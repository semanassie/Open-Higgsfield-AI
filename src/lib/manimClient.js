// Browser-side seam for Manim. Desktop Electron only in this slice.

import { isLocalAIAvailable } from './localInferenceClient.js';

function desktop() {
    return isLocalAIAvailable();
}

export const manim = {
    async getStatus() {
        if (desktop()) return window.localAI.manim.getStatus();
        return { found: false, binaryPath: '', ready: false, desktopOnly: true };
    },

    async setBinaryPath(binaryPath) {
        if (desktop()) return window.localAI.manim.setBinaryPath(binaryPath);
        throw new Error('Manim runs through the desktop app');
    },

    async probe() {
        if (desktop()) return window.localAI.manim.probe();
        return { ok: false, error: 'desktop only' };
    },

    async render(params = {}) {
        if (desktop()) return window.localAI.manim.render(params);
        throw new Error('Manim runs through the desktop app');
    },

    async openOutput(outPath) {
        if (desktop()) return window.localAI.manim.openOutput(outPath);
        return outPath;
    },

    cancel() {
        if (desktop()) window.localAI.manim.cancel();
    },
};
