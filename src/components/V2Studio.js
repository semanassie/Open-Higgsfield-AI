import { isLocalAIAvailable } from '../lib/localInferenceClient.js';
import { v2 } from '../lib/v2Client.js';
import { t, tf } from '../lib/i18n.js';

export function V2Studio() {
    const container = document.createElement('div');
    container.className = 'w-full h-full overflow-y-auto bg-app-bg text-white';
    container.dataset.studio = 'versions';

    const inner = document.createElement('div');
    inner.className = 'max-w-3xl mx-auto px-6 py-10 flex flex-col gap-6';
    container.appendChild(inner);

    inner.innerHTML = `
        <div class="flex flex-col gap-2">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('v2.kicker')}</div>
            <h1 class="text-3xl font-bold tracking-tight">${t('v2.title')}</h1>
            <p class="text-secondary text-sm">${t('v2.subtitle')}</p>
        </div>
        <div id="v2-status" class="text-sm text-white/70"></div>
        <div id="v2-note" class="hidden text-xs text-amber-200/90"></div>
        <div id="v2-path" class="hidden flex flex-col gap-2"></div>
        <div id="v2-project" class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('v2.projectTitle')}</div>
            <div id="v2-project-path" class="text-sm text-white/80 break-all"></div>
            <div class="flex flex-wrap gap-2">
                <button id="v2-pick" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('v2.pickProject')}</button>
                <button id="v2-init" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('v2.init')}</button>
            </div>
        </div>
        <div class="flex flex-wrap gap-2">
            <button id="v2-log" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary/20 text-primary border border-primary/30">${t('v2.log')}</button>
            <button id="v2-diff" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary/20 text-primary border border-primary/30">${t('v2.diff')}</button>
            <button id="v2-import" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('v2.import')}</button>
            <button id="v2-push" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('v2.push')}</button>
            <button id="v2-cancel" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/10 text-white/70">${t('common.cancel')}</button>
        </div>
        <div id="v2-restore-row" class="flex gap-2 items-center">
            <input id="v2-restore-input" type="text" placeholder="${t('v2.restorePlaceholder')}"
                class="flex-1 rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-white outline-none">
            <button id="v2-restore" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('v2.restore')}</button>
        </div>
        <pre id="v2-output" class="text-xs leading-relaxed rounded-xl border border-white/10 bg-black/40 p-4 overflow-auto max-h-96 text-white/80 whitespace-pre-wrap"></pre>
    `;

    const statusEl = inner.querySelector('#v2-status');
    const noteEl = inner.querySelector('#v2-note');
    const pathRow = inner.querySelector('#v2-path');
    const projectPathEl = inner.querySelector('#v2-project-path');
    const outputEl = inner.querySelector('#v2-output');
    const pickBtn = inner.querySelector('#v2-pick');
    const initBtn = inner.querySelector('#v2-init');
    const logBtn = inner.querySelector('#v2-log');
    const diffBtn = inner.querySelector('#v2-diff');
    const importBtn = inner.querySelector('#v2-import');
    const pushBtn = inner.querySelector('#v2-push');
    const cancelBtn = inner.querySelector('#v2-cancel');
    const restoreBtn = inner.querySelector('#v2-restore');
    const restoreInput = inner.querySelector('#v2-restore-input');
    const actionBtns = [pickBtn, initBtn, logBtn, diffBtn, importBtn, pushBtn, restoreBtn];

    const bridgeMode = !isLocalAIAvailable();
    let busy = false;

    const setBusy = (next) => {
        busy = next;
        actionBtns.forEach((btn) => { btn.disabled = next; });
    };

    const showOutput = (text) => {
        outputEl.textContent = text || '';
    };

    pathRow.innerHTML = `
        <input id="v2-bin-input" type="text" placeholder="${t('v2.pathPlaceholder')}"
            class="w-full rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-white outline-none">
        <button id="v2-bin-save" class="self-start px-3 py-1.5 rounded-lg text-xs font-bold bg-primary/20 text-primary border border-primary/30">${t('v2.savePath')}</button>
    `;
    const binInput = pathRow.querySelector('#v2-bin-input');
    const binSave = pathRow.querySelector('#v2-bin-save');
    binSave.onclick = async () => {
        try {
            setBusy(true);
            await v2.setBinaryPath(binInput.value);
            await refresh();
        } catch (err) {
            showOutput(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    const refresh = async () => {
        const status = await v2.getStatus();
        if (status.desktopOnly) {
            statusEl.textContent = t('v2.desktopOnly');
            projectPathEl.textContent = '';
            return;
        }
        projectPathEl.textContent = status.projectPath
            ? `${status.projectPath}${status.initialized ? ` · ${t('v2.initialized')}` : ` · ${t('v2.notInitialized')}`}`
            : t('v2.noProject');
        if (status.windowsUnsupportedNote) {
            noteEl.textContent = status.windowsUnsupportedNote;
            noteEl.classList.remove('hidden');
        } else {
            noteEl.classList.add('hidden');
        }
        if (!status.found) {
            statusEl.textContent = t('v2.binaryMissing');
            pathRow.classList.remove('hidden');
            return;
        }
        pathRow.classList.add('hidden');
        const probe = await v2.probe();
        if (!probe.ok) {
            statusEl.textContent = tf('v2.binaryUnusable', probe.error || status.binaryPath);
            pathRow.classList.remove('hidden');
            binInput.value = status.binaryPath || '';
            return;
        }
        statusEl.textContent = tf('v2.binaryFound', probe.version || status.binaryPath);
    };

    const run = async (label, fn) => {
        if (busy) return;
        setBusy(true);
        showOutput(label);
        try {
            const result = await fn();
            if (result?.cancelled) {
                showOutput(t('v2.cancelled'));
            } else {
                showOutput(result?.output || JSON.stringify(result, null, 2));
            }
            await refresh();
        } catch (err) {
            showOutput(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    pickBtn.onclick = () => run(t('v2.picking'), async () => {
        if (bridgeMode) {
            const path = window.prompt(t('v2.projectPathPrompt'), '');
            if (!path) return { cancelled: true };
            return v2.setProjectPath(path);
        }
        return v2.pickProject();
    });
    initBtn.onclick = () => run(t('v2.initRunning'), () => v2.init());
    logBtn.onclick = () => run(t('v2.logRunning'), () => v2.log());
    diffBtn.onclick = () => run(t('v2.diffRunning'), () => v2.diff());
    importBtn.onclick = () => run(t('v2.importRunning'), () => {
        if (bridgeMode) throw new Error(t('v2.importDesktopOnly'));
        return v2.importFiles({});
    });
    pushBtn.onclick = () => run(t('v2.pushRunning'), () => v2.push());
    restoreBtn.onclick = () => run(t('v2.restoreRunning'), () => v2.restore(restoreInput.value));
    cancelBtn.onclick = () => {
        v2.cancel();
        showOutput(t('v2.cancelled'));
        setBusy(false);
    };

    const unwatch = bridgeMode ? v2.watchProgress((data) => {
        if (!busy || !data) return;
        const secs = Math.max(0, Math.round((data.elapsedMs || 0) / 1000));
        showOutput(tf('v2.workingFor', data.task || 'v2', secs));
    }) : () => {};

    refresh().catch((err) => showOutput(err.message || String(err)));

    container.addEventListener('remove', () => unwatch(), { once: true });
    return container;
}
