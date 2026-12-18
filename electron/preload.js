const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('localAI', {
    isElectron: true,

    // ── sd.cpp engine ──────────────────────────────────────────────────────
    getBinaryStatus: () => ipcRenderer.invoke('local-ai:binary-status'),
    downloadBinary: () => ipcRenderer.invoke('local-ai:download-binary'),

    listModels: () => ipcRenderer.invoke('local-ai:list-models'),
    downloadModel: (modelId) => ipcRenderer.invoke('local-ai:download-model', modelId),
    downloadAuxiliary: (auxKey) => ipcRenderer.invoke('local-ai:download-auxiliary', auxKey),
    deleteModel: (modelId) => ipcRenderer.invoke('local-ai:delete-model', modelId),
    cancelDownload: (modelId) => ipcRenderer.invoke('local-ai:cancel-download', modelId),

    generate: (params) => ipcRenderer.invoke('local-ai:generate', params),
    cancelGeneration: () => ipcRenderer.invoke('local-ai:cancel-generation'),

    // ── Wan2GP engine (remote Gradio server) ───────────────────────────────
    wan2gp: {
        getConfig:  () => ipcRenderer.invoke('wan2gp:get-config'),
        setUrl:     (url) => ipcRenderer.invoke('wan2gp:set-url', url),
        probe:      (url) => ipcRenderer.invoke('wan2gp:probe', url),
        listModels: () => ipcRenderer.invoke('wan2gp:list-models'),
        generate:   (params) => ipcRenderer.invoke('wan2gp:generate', params),
        cancelGeneration: () => ipcRenderer.invoke('wan2gp:cancel-generation'),
        uploadFile: (payload) => ipcRenderer.invoke('wan2gp:upload-file', payload),
    },

    // ── vork engine (official local binary, stills only in this slice) ──
    vork: {
        getStatus: () => ipcRenderer.invoke('vork:get-status'),
        setBinaryPath: (binaryPath) => ipcRenderer.invoke('vork:set-binary-path', binaryPath),
        probe: () => ipcRenderer.invoke('vork:probe'),
        getScene: () => ipcRenderer.invoke('vork:get-scene'),
        writeScene: (scene) => ipcRenderer.invoke('vork:write-scene', scene),
        setup: () => ipcRenderer.invoke('vork:setup'),
        importGltf: (sourcePath) => ipcRenderer.invoke('vork:import-gltf', sourcePath ? { sourcePath } : {}),
        render: (params) => ipcRenderer.invoke('vork:render', params),
        openOutput: (outPath) => ipcRenderer.invoke('vork:open-output', outPath),
        cancel: () => ipcRenderer.invoke('vork:cancel'),
        runpodStatus: () => ipcRenderer.invoke('vork:runpod-status'),
        setRunpodKey: (apiKey) => ipcRenderer.invoke('vork:runpod-set-key', apiKey),
        runpodQuote: () => ipcRenderer.invoke('vork:runpod-quote'),
        renderRunpod: (params) => ipcRenderer.invoke('vork:runpod-render', params),
        openRunpodBilling: () => ipcRenderer.invoke('vork:runpod-open-billing'),
    },

    // ── v2 (video project version control CLI) ──
    v2: {
        getStatus: () => ipcRenderer.invoke('v2:get-status'),
        setBinaryPath: (binaryPath) => ipcRenderer.invoke('v2:set-binary-path', binaryPath),
        setProjectPath: (projectPath) => ipcRenderer.invoke('v2:set-project-path', projectPath),
        pickProject: () => ipcRenderer.invoke('v2:pick-project'),
        probe: () => ipcRenderer.invoke('v2:probe'),
        init: () => ipcRenderer.invoke('v2:init'),
        log: () => ipcRenderer.invoke('v2:log'),
        save: (params) => ipcRenderer.invoke('v2:save', params),
        restore: (version) => ipcRenderer.invoke('v2:restore', version),
        importFiles: (params) => ipcRenderer.invoke('v2:import', params),
        diff: () => ipcRenderer.invoke('v2:diff'),
        push: () => ipcRenderer.invoke('v2:push'),
        cancel: () => ipcRenderer.invoke('v2:cancel'),
    },

    // ── map-explainer (Playwright + ffmpeg vertical map shorts) ──
    map: {
        getStatus: () => ipcRenderer.invoke('map:get-status'),
        newProject: (params) => ipcRenderer.invoke('map:new-project', params || {}),
        setProject: (params) => ipcRenderer.invoke('map:set-project', params || {}),
        getFilm: () => ipcRenderer.invoke('map:get-film'),
        writeFilm: (params) => ipcRenderer.invoke('map:write-film', params || {}),
        ensurePlaywright: (params) => ipcRenderer.invoke('map:ensure-playwright', params || {}),
        stills: (params) => ipcRenderer.invoke('map:stills', params || {}),
        render: () => ipcRenderer.invoke('map:render'),
        openOutput: (outPath) => ipcRenderer.invoke('map:open-output', outPath),
        cancel: () => ipcRenderer.invoke('map:cancel'),
    },

    // ── Finn / kutzergast (puppeteer-core + Chrome + ffmpeg) ──
    finn: {
        getStatus: () => ipcRenderer.invoke('finn:get-status'),
        newProject: (params) => ipcRenderer.invoke('finn:new-project', params || {}),
        setProject: (params) => ipcRenderer.invoke('finn:set-project', params || {}),
        getEpisode: () => ipcRenderer.invoke('finn:get-episode'),
        writeEpisode: (params) => ipcRenderer.invoke('finn:write-episode', params || {}),
        ensureDeps: (params) => ipcRenderer.invoke('finn:ensure-deps', params || {}),
        frames: (params) => ipcRenderer.invoke('finn:frames', params || {}),
        proof: (params) => ipcRenderer.invoke('finn:proof', params || {}),
        render: (params) => ipcRenderer.invoke('finn:render', params || {}),
        openOutput: (outPath) => ipcRenderer.invoke('finn:open-output', outPath),
        cancel: () => ipcRenderer.invoke('finn:cancel'),
    },

    // ── Coded 3D Shorts (three.js renderOut + edge-tts + ffmpeg) ──
    shorts: {
        getStatus: () => ipcRenderer.invoke('shorts:get-status'),
        newProject: (params) => ipcRenderer.invoke('shorts:new-project', params || {}),
        saveBrief: (params) => ipcRenderer.invoke('shorts:save-brief', params || {}),
        getBrief: () => ipcRenderer.invoke('shorts:get-brief'),
        ensureDeps: (params) => ipcRenderer.invoke('shorts:ensure-deps', params || {}),
        voice: (params) => ipcRenderer.invoke('shorts:voice', params || {}),
        stills: (params) => ipcRenderer.invoke('shorts:stills', params || {}),
        render: (params) => ipcRenderer.invoke('shorts:render', params || {}),
        openOutput: (outPath) => ipcRenderer.invoke('shorts:open-output', outPath),
        cancel: () => ipcRenderer.invoke('shorts:cancel'),
    },

    // ── Blender (headless local build + RunPod Cycles still) ──
    blender: {
        getStatus: () => ipcRenderer.invoke('blender:get-status'),
        setBinaryPath: (binaryPath) => ipcRenderer.invoke('blender:set-binary-path', binaryPath),
        getSettings: () => ipcRenderer.invoke('blender:get-settings'),
        setSettings: (settings) => ipcRenderer.invoke('blender:set-settings', settings),
        probe: () => ipcRenderer.invoke('blender:probe'),
        build: (params) => ipcRenderer.invoke('blender:build', params || {}),
        render: (params) => ipcRenderer.invoke('blender:render', params || {}),
        newEpisode: (params) => ipcRenderer.invoke('blender:new-episode', params || {}),
        ecomBuild: (params) => ipcRenderer.invoke('blender:ecom-build', params || {}),
        cancel: () => ipcRenderer.invoke('blender:cancel'),
        runpodStatus: () => ipcRenderer.invoke('blender:runpod-status'),
        setRunpodKey: (apiKey) => ipcRenderer.invoke('blender:runpod-set-key', apiKey),
        runpodQuote: () => ipcRenderer.invoke('blender:runpod-quote'),
        openRunpodBilling: () => ipcRenderer.invoke('blender:runpod-open-billing'),
    },

    // ── Remotion (local Node explainer mp4) ──
    remotion: {
        getStatus: () => ipcRenderer.invoke('remotion:get-status'),
        probe: () => ipcRenderer.invoke('remotion:probe'),
        ensureDeps: (params) => ipcRenderer.invoke('remotion:ensure-deps', params || {}),
        still: (params) => ipcRenderer.invoke('remotion:still', params || {}),
        render: (params) => ipcRenderer.invoke('remotion:render', params || {}),
        openOutput: (outPath) => ipcRenderer.invoke('remotion:open-output', outPath),
        cancel: () => ipcRenderer.invoke('remotion:cancel'),
    },

    // ── Manim (local Python animation if binary exists) ──
    manim: {
        getStatus: () => ipcRenderer.invoke('manim:get-status'),
        setBinaryPath: (binaryPath) => ipcRenderer.invoke('manim:set-binary-path', binaryPath),
        probe: () => ipcRenderer.invoke('manim:probe'),
        render: (params) => ipcRenderer.invoke('manim:render', params || {}),
        openOutput: (outPath) => ipcRenderer.invoke('manim:open-output', outPath),
        cancel: () => ipcRenderer.invoke('manim:cancel'),
    },

    // ── Three.js recording export (webm → optional mp4 via ffmpeg) ──
    three: {
        getStatus: () => ipcRenderer.invoke('three:get-status'),
        saveRecording: (params) => ipcRenderer.invoke('three:save-recording', params || {}),
        openOutput: (outPath) => ipcRenderer.invoke('three:open-output', outPath),
    },

    // Progress events — both engines emit on local-ai:progress
    onProgress: (callback) => {
        const listener = (_, data) => callback(data);
        ipcRenderer.on('local-ai:progress', listener);
        return () => ipcRenderer.removeListener('local-ai:progress', listener);
    },
    onDownloadProgress: (callback) => {
        const listener = (_, data) => callback(data);
        ipcRenderer.on('local-ai:download-progress', listener);
        return () => ipcRenderer.removeListener('local-ai:download-progress', listener);
    },
});
