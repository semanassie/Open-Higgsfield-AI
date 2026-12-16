import { isLocalAIAvailable } from '../lib/localInferenceClient.js';
import { finn } from '../lib/finnClient.js';
import { t, tf } from '../lib/i18n.js';

export function FinnStudio() {
    const container = document.createElement('div');
    container.className = 'w-full h-full overflow-y-auto bg-app-bg text-white';
    container.dataset.studio = 'finn';

    const inner = document.createElement('div');
    inner.className = 'max-w-3xl mx-auto px-6 py-10 flex flex-col gap-6';
    container.appendChild(inner);

    inner.innerHTML = `
        <div class="flex flex-col gap-2">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('finn.kicker')}</div>
            <h1 class="text-3xl font-bold tracking-tight">${t('finn.title')}</h1>
            <p class="text-secondary text-sm">${t('finn.subtitle')}</p>
        </div>
        <div id="finn-status" class="text-sm text-white/70"></div>
        <div id="finn-project" class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('finn.projectTitle')}</div>
            <div id="finn-project-path" class="text-sm text-white/80 break-all"></div>
            <div class="flex flex-wrap gap-2">
                <button id="finn-new" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('finn.newProject')}</button>
                <button id="finn-deps" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('finn.ensureDeps')}</button>
            </div>
        </div>
        <div class="flex flex-col gap-2">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('finn.episodeTitle')}</div>
            <textarea id="finn-episode" rows="14"
                class="w-full rounded-xl bg-black/40 border border-white/10 px-3 py-2 text-xs font-mono text-white/85 outline-none resize-y min-h-[10rem]"
                spellcheck="false"></textarea>
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('finn.productionTitle')}</div>
            <textarea id="finn-production" rows="6"
                class="w-full rounded-xl bg-black/40 border border-white/10 px-3 py-2 text-xs font-mono text-white/85 outline-none resize-y"
                spellcheck="false"></textarea>
            <div class="flex flex-wrap gap-2">
                <button id="finn-save" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary/20 text-primary border border-primary/30">${t('finn.saveEpisode')}</button>
                <button id="finn-reload" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('finn.reloadEpisode')}</button>
            </div>
        </div>
        <div class="flex flex-wrap gap-2 items-center">
            <label class="text-xs text-white/60">${t('finn.filmLabel')}
                <input id="finn-film" type="text" value="custom"
                    class="ml-2 w-28 rounded-lg bg-white/5 border border-white/10 px-2 py-1.5 text-xs text-white outline-none">
            </label>
            <input id="finn-times" type="text" value="2.8,7.2,19.7,27.5,37.6,46.7" placeholder="${t('finn.framesPlaceholder')}"
                class="flex-1 min-w-[10rem] rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-white outline-none">
            <button id="finn-frames" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary/20 text-primary border border-primary/30">${t('finn.frames')}</button>
            <button id="finn-proof" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('finn.proof')}</button>
            <button id="finn-render" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('finn.render')}</button>
            <button id="finn-open" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('finn.openOutput')}</button>
            <button id="finn-cancel" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/10 text-white/70">${t('common.cancel')}</button>
        </div>
        <div id="finn-sheet" class="hidden rounded-xl border border-white/10 bg-black/40 p-3"></div>
        <pre id="finn-output" class="text-xs leading-relaxed rounded-xl border border-white/10 bg-black/40 p-4 overflow-auto max-h-64 text-white/80 whitespace-pre-wrap"></pre>
    `;

    const statusEl = inner.querySelector('#finn-status');
    const projectPathEl = inner.querySelector('#finn-project-path');
    const episodeEl = inner.querySelector('#finn-episode');
    const productionEl = inner.querySelector('#finn-production');
    const filmEl = inner.querySelector('#finn-film');
    const timesEl = inner.querySelector('#finn-times');
    const outputEl = inner.querySelector('#finn-output');
    const sheetEl = inner.querySelector('#finn-sheet');
    const newBtn = inner.querySelector('#finn-new');
    const depsBtn = inner.querySelector('#finn-deps');
    const saveBtn = inner.querySelector('#finn-save');
    const reloadBtn = inner.querySelector('#finn-reload');
    const framesBtn = inner.querySelector('#finn-frames');
    const proofBtn = inner.querySelector('#finn-proof');
    const renderBtn = inner.querySelector('#finn-render');
    const openBtn = inner.querySelector('#finn-open');
    const cancelBtn = inner.querySelector('#finn-cancel');
    const actionBtns = [newBtn, depsBtn, saveBtn, reloadBtn, framesBtn, proofBtn, renderBtn, openBtn];

    const bridgeMode = !isLocalAIAvailable();
    let busy = false;
    let lastVideoPath = '';
    let lastFramePath = '';

    const setBusy = (next) => {
        busy = next;
        actionBtns.forEach((btn) => { btn.disabled = next; });
    };

    const showOutput = (text) => {
        outputEl.textContent = text || '';
    };

    const showSheet = (sheetUrl) => {
        if (!sheetUrl) {
            sheetEl.classList.add('hidden');
            sheetEl.innerHTML = '';
            return;
        }
        sheetEl.classList.remove('hidden');
        sheetEl.innerHTML = `<img alt="frame preview" class="w-full rounded-lg" src="${sheetUrl}">`;
    };

    const loadEpisode = async () => {
        const data = await finn.getEpisode();
        episodeEl.value = data.episode || '';
        productionEl.value = data.production || '';
        return data;
    };

    const refresh = async () => {
        const status = await finn.getStatus();
        if (status.desktopOnly) {
            statusEl.textContent = t('finn.desktopOnly');
            projectPathEl.textContent = '';
            return status;
        }
        if (!status.studioFound) {
            statusEl.textContent = t('finn.studioMissing');
        } else if (!status.nodeOk) {
            statusEl.textContent = tf('finn.nodeBad', status.nodeVersion || '?');
        } else if (!status.chromeOk) {
            statusEl.textContent = t('finn.chromeMissing');
        } else if (!status.projectPath) {
            statusEl.textContent = t('finn.noProject');
        } else if (!status.depsReady) {
            statusEl.textContent = t('finn.depsMissing');
        } else {
            statusEl.textContent = t('finn.ready');
        }
        projectPathEl.textContent = status.projectPath
            ? `${status.projectPath}${status.hasEpisode ? ` · ${t('finn.hasEpisode')}` : ''}`
            : t('finn.noProject');
        if (status.hasEpisode && !episodeEl.value) {
            try { await loadEpisode(); } catch { /* empty until project exists */ }
        }
        return status;
    };

    const run = async (label, fn) => {
        if (busy) return;
        setBusy(true);
        showOutput(label);
        try {
            const result = await fn();
            showOutput(result?.output || result?.message || JSON.stringify(result, null, 2));
            if (result?.sheetUrl) showSheet(result.sheetUrl);
            if (result?.frames?.[0]) lastFramePath = result.frames[0];
            if (result?.videoPath) lastVideoPath = result.videoPath;
            await refresh();
        } catch (err) {
            showOutput(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    newBtn.onclick = () => run(t('finn.newRunning'), async () => {
        const created = await finn.newProject({});
        await loadEpisode();
        return created;
    });
    depsBtn.onclick = () => run(t('finn.depsRunning'), () => finn.ensureDeps({}));
    saveBtn.onclick = () => run(t('finn.saveRunning'), () => finn.writeEpisode({
        episode: episodeEl.value,
        production: productionEl.value,
    }));
    reloadBtn.onclick = () => run(t('finn.reloadRunning'), () => loadEpisode());
    framesBtn.onclick = () => run(t('finn.framesRunning'), () => finn.frames({
        film: filmEl.value.trim() || 'custom',
        times: timesEl.value,
    }));
    proofBtn.onclick = () => {
        if (!window.confirm(t('finn.confirmProof'))) return;
        run(t('finn.proofRunning'), () => finn.proof({
            film: filmEl.value.trim() || 'custom',
            replace: true,
        }));
    };
    renderBtn.onclick = () => {
        if (!window.confirm(t('finn.confirmRender'))) return;
        run(t('finn.renderRunning'), () => finn.render({
            film: filmEl.value.trim() || 'custom',
            replace: true,
        }));
    };
    openBtn.onclick = () => run(t('finn.openRunning'), async () => {
        const target = lastVideoPath || lastFramePath;
        if (!target) throw new Error(t('finn.noOutput'));
        await finn.openOutput(target);
        return { output: target };
    });
    cancelBtn.onclick = () => {
        finn.cancel();
        showOutput(t('finn.cancelled'));
        setBusy(false);
    };

    const unwatch = bridgeMode ? finn.watchProgress((data) => {
        if (!busy || !data) return;
        const secs = Math.max(0, Math.round((data.elapsedMs || 0) / 1000));
        showOutput(tf('finn.workingFor', data.task || 'finn', secs));
    }) : () => {};

    refresh().catch((err) => showOutput(err.message || String(err)));
    container.addEventListener('remove', () => unwatch(), { once: true });
    return container;
}
