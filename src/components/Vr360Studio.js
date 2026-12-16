import { muapi } from '../lib/muapi.js';
import { getVr360Prompts, getVr360Settings, VR360_STEPS } from '../lib/vr360.js';
import { fillDayPrompt } from '../lib/vr360Core.js';
import { t, tf } from '../lib/i18n.js';

const STEP_META = {
    day: { titleKey: 'vr360.stepDay', kind: 't2i' },
    evening: { titleKey: 'vr360.stepEvening', kind: 'i2i' },
    depth: { titleKey: 'vr360.stepDepth', kind: 'i2i' },
    normals: { titleKey: 'vr360.stepNormals', kind: 'i2i' },
    emissive: { titleKey: 'vr360.stepEmissive', kind: 'i2i' },
    occlusion: { titleKey: 'vr360.stepOcclusion', kind: 'i2i' },
};

export function Vr360Studio() {
    const container = document.createElement('div');
    container.className = 'w-full h-full overflow-y-auto bg-app-bg text-white';
    container.dataset.studio = 'vr360';

    const prompts = getVr360Prompts();
    const settings = getVr360Settings();
    const urls = Object.fromEntries(VR360_STEPS.map((id) => [id, '']));
    let busy = false;

    const inner = document.createElement('div');
    inner.className = 'max-w-3xl mx-auto px-6 py-10 flex flex-col gap-8';
    container.appendChild(inner);

    const stepsHtml = VR360_STEPS.map((id) => `
        <section class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3" data-step="${id}">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t(STEP_META[id].titleKey)}</div>
            <textarea id="vr360-prompt-${id}" rows="${id === 'day' ? 8 : 5}"
                class="w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs font-mono text-white/85 outline-none resize-y"></textarea>
            <div class="flex flex-wrap gap-2">
                <button id="vr360-copy-${id}" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('vr360.copyPrompt')}</button>
                <button id="vr360-run-${id}" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('vr360.confirmGenerate')}</button>
            </div>
            <div id="vr360-preview-${id}" class="hidden"></div>
        </section>
    `).join('');

    inner.innerHTML = `
        <div class="flex flex-col gap-2">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('vr360.kicker')}</div>
            <h1 class="text-3xl font-bold tracking-tight">${t('vr360.title')}</h1>
            <p class="text-secondary text-sm">${t('vr360.subtitle')}</p>
            <p class="text-xs text-white/50 m-0">${tf('vr360.modelsMeta', settings.t2i, settings.i2i, settings.aspect, settings.resolution || '—')}</p>
        </div>
        <div id="vr360-status" class="text-sm text-white/70"></div>
        <label class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('vr360.briefLabel')}
            <textarea id="vr360-brief" rows="3"
                class="mt-2 w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-sm text-white/85 outline-none resize-y"
                placeholder="${t('vr360.briefPlaceholder')}"></textarea>
        </label>
        ${stepsHtml}
    `;

    const statusEl = inner.querySelector('#vr360-status');
    const briefEl = inner.querySelector('#vr360-brief');
    const runBtns = VR360_STEPS.map((id) => inner.querySelector(`#vr360-run-${id}`));

    for (const id of VR360_STEPS) {
        const ta = inner.querySelector(`#vr360-prompt-${id}`);
        ta.value = prompts[id];
    }

    const setBusy = (next) => {
        busy = next;
        runBtns.forEach((btn) => { btn.disabled = next; });
    };

    const setStatus = (msg) => {
        statusEl.textContent = msg || '';
    };

    const showImage = (id, url) => {
        const el = inner.querySelector(`#vr360-preview-${id}`);
        if (!url) {
            el.classList.add('hidden');
            el.innerHTML = '';
            return;
        }
        el.classList.remove('hidden');
        el.innerHTML = `<img alt="${id}" class="w-full max-h-80 object-contain rounded-lg border border-white/10" src="${url}">`;
    };

    const copyText = async (text) => {
        try {
            await navigator.clipboard.writeText(text);
            setStatus(t('vr360.copied'));
        } catch {
            setStatus(t('vr360.copyFailed'));
        }
    };

    const syncDayPrompt = () => {
        const brief = briefEl.value.trim();
        const dayTa = inner.querySelector('#vr360-prompt-day');
        if (brief) {
            try {
                dayTa.value = fillDayPrompt(prompts.day, brief);
            } catch {
                // keep current
            }
        }
    };

    briefEl.addEventListener('change', syncDayPrompt);
    briefEl.addEventListener('blur', syncDayPrompt);

    for (const id of VR360_STEPS) {
        inner.querySelector(`#vr360-copy-${id}`).onclick = () => {
            copyText(inner.querySelector(`#vr360-prompt-${id}`).value);
        };
        inner.querySelector(`#vr360-run-${id}`).onclick = async () => {
            if (busy) return;
            syncDayPrompt();
            const model = STEP_META[id].kind === 't2i' ? settings.t2i : settings.i2i;
            if (STEP_META[id].kind === 'i2i' && !urls.day) {
                setStatus(t('vr360.needDay'));
                return;
            }
            if (!window.confirm(tf('vr360.confirmStep', id, model))) return;
            setBusy(true);
            setStatus(tf('vr360.generating', id));
            try {
                const prompt = inner.querySelector(`#vr360-prompt-${id}`).value;
                const common = {
                    model,
                    prompt,
                    resolution: settings.resolution || undefined,
                    output_format: settings.output_format || undefined,
                };
                if (settings.aspectKey === 'size') common.size = settings.aspect;
                else common.aspect_ratio = settings.aspect;

                let res;
                if (STEP_META[id].kind === 't2i') {
                    res = await muapi.generateImage(common);
                } else {
                    res = await muapi.generateI2I({
                        ...common,
                        images_list: [urls.day],
                    });
                }
                const url = res.url || '';
                if (!url) throw new Error(t('vr360.noOutput'));
                urls[id] = url;
                showImage(id, url);
                setStatus(tf('vr360.stepDone', id));
            } catch (err) {
                setStatus(err.message || String(err));
            } finally {
                setBusy(false);
            }
        };
    }

    setStatus(t('vr360.ready'));
    return container;
}
