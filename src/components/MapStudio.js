import { isLocalAIAvailable } from '../lib/localInferenceClient.js';
import { map } from '../lib/mapClient.js';
import { t, tf } from '../lib/i18n.js';

export function MapStudio() {
    const container = document.createElement('div');
    container.className = 'w-full h-full overflow-y-auto bg-app-bg text-white';
    container.dataset.studio = 'maps';

    const inner = document.createElement('div');
    inner.className = 'max-w-3xl mx-auto px-6 py-10 flex flex-col gap-6';
    container.appendChild(inner);

    inner.innerHTML = `
        <div class="flex flex-col gap-2">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('map.kicker')}</div>
            <h1 class="text-3xl font-bold tracking-tight">${t('map.title')}</h1>
            <p class="text-secondary text-sm">${t('map.subtitle')}</p>
        </div>
        <div id="map-status" class="text-sm text-white/70"></div>
        <div id="map-project" class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('map.projectTitle')}</div>
            <div id="map-project-path" class="text-sm text-white/80 break-all"></div>
            <div class="flex flex-wrap gap-2">
                <button id="map-new" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('map.newProject')}</button>
                <button id="map-playwright" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('map.ensurePlaywright')}</button>
            </div>
        </div>
        <div class="flex flex-col gap-2">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('map.filmTitle')}</div>
            <textarea id="map-film" rows="16"
                class="w-full rounded-xl bg-black/40 border border-white/10 px-3 py-2 text-xs font-mono text-white/85 outline-none resize-y min-h-[12rem]"
                spellcheck="false"></textarea>
            <div class="flex flex-wrap gap-2">
                <button id="map-save-film" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary/20 text-primary border border-primary/30">${t('map.saveFilm')}</button>
                <button id="map-reload-film" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('map.reloadFilm')}</button>
            </div>
        </div>
        <div class="flex flex-wrap gap-2 items-center">
            <input id="map-stills-times" type="text" value="2,10,17,23,28" placeholder="${t('map.stillsPlaceholder')}"
                class="flex-1 min-w-[10rem] rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-white outline-none">
            <button id="map-stills" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary/20 text-primary border border-primary/30">${t('map.stills')}</button>
            <button id="map-render" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('map.render')}</button>
            <button id="map-open" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('map.openOutput')}</button>
            <button id="map-cancel" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/10 text-white/70">${t('common.cancel')}</button>
        </div>
        <div id="map-sheet" class="hidden rounded-xl border border-white/10 bg-black/40 p-3"></div>
        <pre id="map-output" class="text-xs leading-relaxed rounded-xl border border-white/10 bg-black/40 p-4 overflow-auto max-h-64 text-white/80 whitespace-pre-wrap"></pre>
    `;

    const statusEl = inner.querySelector('#map-status');
    const projectPathEl = inner.querySelector('#map-project-path');
    const filmEl = inner.querySelector('#map-film');
    const outputEl = inner.querySelector('#map-output');
    const sheetEl = inner.querySelector('#map-sheet');
    const stillsTimes = inner.querySelector('#map-stills-times');
    const newBtn = inner.querySelector('#map-new');
    const playwrightBtn = inner.querySelector('#map-playwright');
    const saveFilmBtn = inner.querySelector('#map-save-film');
    const reloadFilmBtn = inner.querySelector('#map-reload-film');
    const stillsBtn = inner.querySelector('#map-stills');
    const renderBtn = inner.querySelector('#map-render');
    const openBtn = inner.querySelector('#map-open');
    const cancelBtn = inner.querySelector('#map-cancel');
    const actionBtns = [newBtn, playwrightBtn, saveFilmBtn, reloadFilmBtn, stillsBtn, renderBtn, openBtn];

    const bridgeMode = !isLocalAIAvailable();
    let busy = false;
    let lastVideoPath = '';
    let lastSheetPath = '';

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
        sheetEl.innerHTML = `<img alt="contact sheet" class="w-full rounded-lg" src="${sheetUrl}">`;
    };

    const loadFilm = async () => {
        const film = await map.getFilm();
        filmEl.value = film.content || '';
        return film;
    };

    const refresh = async () => {
        const status = await map.getStatus();
        if (status.desktopOnly) {
            statusEl.textContent = t('map.desktopOnly');
            projectPathEl.textContent = '';
            return status;
        }
        if (!status.templateFound) {
            statusEl.textContent = t('map.templateMissing');
        } else if (!status.projectPath) {
            statusEl.textContent = t('map.noProject');
        } else {
            statusEl.textContent = status.playwrightReady
                ? t('map.ready')
                : t('map.playwrightMissing');
        }
        projectPathEl.textContent = status.projectPath
            ? `${status.projectPath}${status.hasFilm ? ` · ${t('map.hasFilm')}` : ''}`
            : t('map.noProject');
        lastSheetPath = status.sheetPath || '';
        lastVideoPath = status.videoPath || '';
        if (status.hasFilm && !filmEl.value) {
            try { await loadFilm(); } catch { /* empty until project exists */ }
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
            if (result?.sheetPath) lastSheetPath = result.sheetPath;
            if (result?.videoPath) lastVideoPath = result.videoPath;
            await refresh();
        } catch (err) {
            showOutput(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    newBtn.onclick = () => run(t('map.newRunning'), async () => {
        const created = await map.newProject({});
        await loadFilm();
        return created;
    });
    playwrightBtn.onclick = () => run(t('map.playwrightRunning'), () => map.ensurePlaywright({}));
    saveFilmBtn.onclick = () => run(t('map.saveRunning'), () => map.writeFilm({ content: filmEl.value }));
    reloadFilmBtn.onclick = () => run(t('map.reloadRunning'), () => loadFilm());
    stillsBtn.onclick = () => run(t('map.stillsRunning'), () => map.stills({ times: stillsTimes.value }));
    renderBtn.onclick = () => run(t('map.renderRunning'), () => map.render());
    openBtn.onclick = () => run(t('map.openRunning'), async () => {
        const target = lastVideoPath || lastSheetPath;
        if (!target) throw new Error(t('map.noOutput'));
        await map.openOutput(target);
        return { output: target };
    });
    cancelBtn.onclick = () => {
        map.cancel();
        showOutput(t('map.cancelled'));
        setBusy(false);
    };

    const unwatch = bridgeMode ? map.watchProgress((data) => {
        if (!busy || !data) return;
        const secs = Math.max(0, Math.round((data.elapsedMs || 0) / 1000));
        showOutput(tf('map.workingFor', data.task || 'map', secs));
    }) : () => {};

    refresh().catch((err) => showOutput(err.message || String(err)));
    container.addEventListener('remove', () => unwatch(), { once: true });
    return container;
}
