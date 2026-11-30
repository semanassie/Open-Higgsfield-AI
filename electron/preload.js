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

    // ── Blender (headless local build + RunPod Cycles still) ──
    blender: {
        getStatus: () => ipcRenderer.invoke('blender:get-status'),
        setBinaryPath: (binaryPath) => ipcRenderer.invoke('blender:set-binary-path', binaryPath),
        getSettings: () => ipcRenderer.invoke('blender:get-settings'),
        setSettings: (settings) => ipcRenderer.invoke('blender:set-settings', settings),
        probe: () => ipcRenderer.invoke('blender:probe'),
        build: (params) => ipcRenderer.invoke('blender:build', params || {}),
        render: (params) => ipcRenderer.invoke('blender:render', params || {}),
        cancel: () => ipcRenderer.invoke('blender:cancel'),
        runpodStatus: () => ipcRenderer.invoke('blender:runpod-status'),
        setRunpodKey: (apiKey) => ipcRenderer.invoke('blender:runpod-set-key', apiKey),
        runpodQuote: () => ipcRenderer.invoke('blender:runpod-quote'),
        openRunpodBilling: () => ipcRenderer.invoke('blender:runpod-open-billing'),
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
