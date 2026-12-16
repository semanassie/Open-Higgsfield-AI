import { muapi } from '../lib/muapi.js';
import {
    SHOT_REF_MODEL,
    SHOT_REF_SETTINGS,
    draftShotPrompt,
    getShotRefSystemPrompt,
    normalizeShotTags,
} from '../lib/shotRef.js';
import { t, tf } from '../lib/i18n.js';

const MAX_IMAGES = SHOT_REF_SETTINGS.maxImages;

export function ShotRefStudio() {
    const container = document.createElement('div');
    container.className = 'w-full h-full overflow-y-auto bg-app-bg text-white';
    container.dataset.studio = 'shotref';

    /** @type {{ url: string, label: string }[]} */
    let images = [];
    let videoUrl = '';
    let videoOutUrl = '';
    let busy = false;

    const inner = document.createElement('div');
    inner.className = 'max-w-3xl mx-auto px-6 py-10 flex flex-col gap-8';
    container.appendChild(inner);

    inner.innerHTML = `
        <div class="flex flex-col gap-2">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('shotref.kicker')}</div>
            <h1 class="text-3xl font-bold tracking-tight">${t('shotref.title')}</h1>
            <p class="text-secondary text-sm">${t('shotref.subtitle')}</p>
            <p class="text-xs text-white/50 m-0">${tf('shotref.modelsMeta', SHOT_REF_MODEL, SHOT_REF_SETTINGS.aspect_ratio, String(SHOT_REF_SETTINGS.duration), SHOT_REF_SETTINGS.resolution)}</p>
        </div>
        <div id="shotref-status" class="text-sm text-white/70"></div>

        <section class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('shotref.stillsTitle')}</div>
            <p class="text-xs text-white/60 m-0">${t('shotref.stillsHint')}</p>
            <label class="text-xs text-white/70">${t('shotref.addStill')}
                <input id="shotref-images" type="file" accept="image/*" multiple
                    class="mt-1 block w-full text-xs text-white/80">
            </label>
            <div id="shotref-image-list" class="flex flex-col gap-2"></div>
        </section>

        <section class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('shotref.videoTitle')}</div>
            <label class="text-xs text-white/70">${t('shotref.videoLabel')}
                <input id="shotref-video" type="file" accept="video/mp4,video/quicktime,video/*"
                    class="mt-1 block w-full text-xs text-white/80">
            </label>
            <div id="shotref-video-status" class="text-xs text-white/50"></div>
        </section>

        <section class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('shotref.notesTitle')}</div>
            <textarea id="shotref-notes" rows="6"
                class="w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs font-mono text-white/85 outline-none resize-y"
                placeholder="${t('shotref.notesPlaceholder')}"></textarea>
            <div class="flex flex-wrap gap-2">
                <button id="shotref-draft" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('shotref.draftPrompt')}</button>
                <button id="shotref-normalize" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('shotref.normalizeTags')}</button>
            </div>
            <label class="text-xs text-white/70">${t('shotref.promptLabel')}
                <textarea id="shotref-prompt" rows="14"
                    class="mt-1 w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs font-mono text-white/85 outline-none resize-y"></textarea>
            </label>
            <div class="flex flex-wrap gap-3 items-end">
                <label class="text-xs text-white/70">${t('shotref.duration')}
                    <input id="shotref-duration" type="number" min="4" max="30" value="${SHOT_REF_SETTINGS.duration}"
                        class="mt-1 block w-24 rounded-lg bg-black/40 border border-white/10 px-2 py-1.5 text-xs text-white">
                </label>
                <label class="text-xs text-white/70">${t('shotref.resolution')}
                    <select id="shotref-resolution"
                        class="mt-1 block rounded-lg bg-black/40 border border-white/10 px-2 py-1.5 text-xs text-white">
                        <option value="480p">480p</option>
                        <option value="720p" selected>720p</option>
                        <option value="1080p">1080p</option>
                        <option value="4k">4k</option>
                    </select>
                </label>
            </div>
            <div class="flex flex-wrap gap-2">
                <button id="shotref-copy" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('shotref.copyPrompt')}</button>
                <button id="shotref-run" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('shotref.confirmGenerate')}</button>
            </div>
            <div id="shotref-preview" class="hidden"></div>
        </section>
    `;

    const statusEl = inner.querySelector('#shotref-status');
    const imageListEl = inner.querySelector('#shotref-image-list');
    const imagesInput = inner.querySelector('#shotref-images');
    const videoInput = inner.querySelector('#shotref-video');
    const videoStatus = inner.querySelector('#shotref-video-status');
    const notesEl = inner.querySelector('#shotref-notes');
    const promptEl = inner.querySelector('#shotref-prompt');
    const durationEl = inner.querySelector('#shotref-duration');
    const resolutionEl = inner.querySelector('#shotref-resolution');
    const previewEl = inner.querySelector('#shotref-preview');
    const draftBtn = inner.querySelector('#shotref-draft');
    const normalizeBtn = inner.querySelector('#shotref-normalize');
    const copyBtn = inner.querySelector('#shotref-copy');
    const runBtn = inner.querySelector('#shotref-run');

    const setBusy = (next) => {
        busy = next;
        [draftBtn, normalizeBtn, copyBtn, runBtn, imagesInput, videoInput].forEach((el) => {
            el.disabled = next;
        });
    };

    const setStatus = (msg) => {
        statusEl.textContent = msg || '';
    };

    const renderImages = () => {
        if (!images.length) {
            imageListEl.innerHTML = `<div class="text-xs text-white/40">${t('shotref.noStills')}</div>`;
            return;
        }
        imageListEl.innerHTML = images.map((item, i) => `
            <div class="flex gap-3 items-start rounded-lg border border-white/10 bg-black/30 p-2" data-idx="${i}">
                <img alt="" src="${item.url}" class="w-16 h-16 object-cover rounded border border-white/10 shrink-0">
                <div class="flex-1 flex flex-col gap-1 min-w-0">
                    <div class="text-[10px] font-bold text-secondary">@Image${i + 1}</div>
                    <input type="text" data-label="${i}" value="${item.label.replace(/"/g, '&quot;')}"
                        class="w-full rounded bg-black/40 border border-white/10 px-2 py-1 text-xs text-white/85 outline-none"
                        placeholder="${t('shotref.labelPlaceholder')}">
                    <button type="button" data-remove="${i}" class="self-start text-[11px] text-white/50 hover:text-white">${t('shotref.removeStill')}</button>
                </div>
            </div>
        `).join('');

        imageListEl.querySelectorAll('[data-label]').forEach((input) => {
            input.oninput = () => {
                const idx = Number(input.getAttribute('data-label'));
                if (images[idx]) images[idx].label = input.value;
            };
        });
        imageListEl.querySelectorAll('[data-remove]').forEach((btn) => {
            btn.onclick = () => {
                const idx = Number(btn.getAttribute('data-remove'));
                images.splice(idx, 1);
                renderImages();
            };
        });
    };

    renderImages();
    setStatus(t('shotref.ready'));

    imagesInput.onchange = async () => {
        const files = Array.from(imagesInput.files || []);
        imagesInput.value = '';
        if (!files.length) return;
        const room = MAX_IMAGES - images.length;
        if (room <= 0) {
            setStatus(tf('shotref.maxStills', String(MAX_IMAGES)));
            return;
        }
        const batch = files.slice(0, room);
        setBusy(true);
        setStatus(t('shotref.uploadingStills'));
        try {
            for (const file of batch) {
                const url = await muapi.uploadFile(file);
                images.push({
                    url,
                    label: file.name.replace(/\.[^.]+$/, '') || `Image ${images.length + 1}`,
                });
            }
            renderImages();
            setStatus(tf('shotref.stillsReady', String(images.length)));
        } catch (err) {
            setStatus(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    videoInput.onchange = async () => {
        const file = videoInput.files?.[0];
        videoUrl = '';
        if (!file) {
            videoStatus.textContent = '';
            return;
        }
        videoStatus.textContent = t('shotref.uploadingVideo');
        setBusy(true);
        try {
            videoUrl = await muapi.uploadFile(file);
            videoStatus.textContent = tf('shotref.videoReady', videoUrl);
            setStatus(t('shotref.videoUploaded'));
        } catch (err) {
            videoStatus.textContent = err.message || String(err);
            setStatus(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    normalizeBtn.onclick = () => {
        promptEl.value = normalizeShotTags(promptEl.value);
        setStatus(t('shotref.tagsNormalized'));
    };

    copyBtn.onclick = async () => {
        try {
            await navigator.clipboard.writeText(promptEl.value);
            setStatus(t('shotref.copied'));
        } catch {
            setStatus(t('shotref.copyFailed'));
        }
    };

    draftBtn.onclick = async () => {
        if (busy) return;
        setBusy(true);
        setStatus(t('shotref.drafting'));
        try {
            const systemPrompt = getShotRefSystemPrompt();
            const userPrompt = draftShotPrompt({
                labels: images.map((im) => im.label),
                notes: notesEl.value,
            });
            const text = await muapi.callLLM(userPrompt, {
                systemPrompt,
                useCase: 'shotref-draft',
            });
            promptEl.value = normalizeShotTags(String(text || '').trim());
            setStatus(t('shotref.draftDone'));
        } catch (err) {
            setStatus(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    runBtn.onclick = async () => {
        if (busy) return;
        if (!images.length) {
            setStatus(t('shotref.needStills'));
            return;
        }
        if (!videoUrl) {
            setStatus(t('shotref.needVideo'));
            return;
        }
        if (!promptEl.value.trim()) {
            setStatus(t('shotref.needPrompt'));
            return;
        }
        if (!window.confirm(tf('shotref.confirmRun', SHOT_REF_MODEL))) return;

        setBusy(true);
        setStatus(t('shotref.generating'));
        try {
            const res = await muapi.generateShotRef({
                model: SHOT_REF_MODEL,
                prompt: promptEl.value,
                images_list: images.map((im) => im.url),
                videos_list: [videoUrl],
                duration: Number(durationEl.value) || SHOT_REF_SETTINGS.duration,
                resolution: resolutionEl.value || SHOT_REF_SETTINGS.resolution,
                aspect_ratio: SHOT_REF_SETTINGS.aspect_ratio,
            });
            videoOutUrl = res.url || '';
            if (!videoOutUrl) throw new Error(t('shotref.noOutput'));
            previewEl.classList.remove('hidden');
            previewEl.innerHTML = `<video controls class="w-full max-h-96 rounded-lg border border-white/10" src="${videoOutUrl}"></video>`;
            setStatus(t('shotref.done'));
        } catch (err) {
            setStatus(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    return container;
}
