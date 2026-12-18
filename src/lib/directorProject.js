/** Director Studio project — survives page refresh (CDN URLs only; no blob:). */

import { validateTimeline } from './directorTimeline.js';
import { validateBrief } from './filmBrief.js';

const STORAGE_KEY = 'director_project';

function sanitizeBrief(value) {
    if (value == null) return null;
    try {
        return validateBrief(value);
    } catch {
        return null;
    }
}

export function createEmptyDirectorProject() {
    return {
        prompt: '',
        shotCount: 4,
        aspectRatio: '16:9',
        qualityTier: 'budget',
        mode: 'manual',
        treatment: 'walkthrough',
        screenplayText: '',
        characters: [],
        characterBindings: [],
        shots: [],
        brief: null,
        stillUrls: [],
        videoUrls: [],
        timeline: null,
        combinedVideoUrl: null,
        status: '',
        pass: 0,
        modelIds: null,
        llmModelId: null,
        updatedAt: null,
    };
}

export function loadDirectorProject() {
    try {
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (!data || typeof data !== 'object') return null;
        const combined = data.combinedVideoUrl?.startsWith('blob:')
            ? null
            : (data.combinedVideoUrl || null);
        let timeline = Object.prototype.hasOwnProperty.call(data, 'timeline')
            ? data.timeline
            : null;
        if (timeline != null && !validateTimeline(timeline)) {
            timeline = null;
        }
        return {
            ...createEmptyDirectorProject(),
            ...data,
            characters: Array.isArray(data.characters) ? data.characters : [],
            characterBindings: Array.isArray(data.characterBindings) ? data.characterBindings : [],
            shots: Array.isArray(data.shots) ? data.shots : [],
            brief: sanitizeBrief(data.brief),
            stillUrls: Array.isArray(data.stillUrls) ? data.stillUrls : [],
            videoUrls: Array.isArray(data.videoUrls) ? data.videoUrls : [],
            timeline,
            combinedVideoUrl: combined,
            treatment: typeof data.treatment === 'string' ? data.treatment : 'walkthrough',
        };
    } catch {
        return null;
    }
}

export function saveDirectorProject(state) {
    const combined = state.combinedVideoUrl?.startsWith('blob:')
        ? null
        : (state.combinedVideoUrl || null);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
        ...state,
        combinedVideoUrl: combined,
        updatedAt: new Date().toISOString(),
    }));
}

export function clearDirectorProject() {
    localStorage.removeItem(STORAGE_KEY);
}
