// Browser-side seam for coded 3D shorts. Desktop Electron only.

import { isLocalAIAvailable } from './localInferenceClient.js';

function desktop() {
    return isLocalAIAvailable() && window.localAI?.shorts;
}

export const shorts = {
    async getStatus() {
        if (desktop()) return window.localAI.shorts.getStatus();
        return {
            ready: false,
            studioFound: false,
            nodeOk: false,
            depsReady: false,
            chromeOk: false,
            ffmpegOk: false,
            desktopOnly: true,
        };
    },

    async newProject(params = {}) {
        if (desktop()) return window.localAI.shorts.newProject(params);
        throw new Error('Coded 3D Shorts runs through the desktop app');
    },

    async saveBrief(params = {}) {
        if (desktop()) return window.localAI.shorts.saveBrief(params);
        throw new Error('Coded 3D Shorts runs through the desktop app');
    },

    async getBrief() {
        if (desktop()) return window.localAI.shorts.getBrief();
        throw new Error('Coded 3D Shorts runs through the desktop app');
    },

    async ensureDeps(params = {}) {
        if (desktop()) return window.localAI.shorts.ensureDeps(params);
        throw new Error('Coded 3D Shorts runs through the desktop app');
    },

    async voice(params = {}) {
        if (desktop()) return window.localAI.shorts.voice(params);
        throw new Error('Coded 3D Shorts runs through the desktop app');
    },

    async stills(params = {}) {
        if (desktop()) return window.localAI.shorts.stills(params);
        throw new Error('Coded 3D Shorts runs through the desktop app');
    },

    async render(params = {}) {
        if (desktop()) return window.localAI.shorts.render(params);
        throw new Error('Coded 3D Shorts runs through the desktop app');
    },

    async openOutput(outPath) {
        if (desktop()) return window.localAI.shorts.openOutput(outPath);
        return outPath;
    },

    cancel() {
        if (desktop()) window.localAI.shorts.cancel();
    },
};
