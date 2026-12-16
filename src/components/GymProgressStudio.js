import { muapi } from '../lib/muapi.js';
import { GYM_MODELS, GYM_SETTINGS, getGymPrompts } from '../lib/gymProgress.js';
import { t, tf } from '../lib/i18n.js';

export function GymProgressStudio() {
    const container = document.createElement('div');
    container.className = 'w-full h-full overflow-y-auto bg-app-bg text-white';
    container.dataset.studio = 'gym';

    const prompts = getGymPrompts();
    let selfieUrl = '';
    let sheetUrl = '';
    let video1Url = '';
    let videoOutUrl = '';
    let busy = false;

    const inner = document.createElement('div');
    inner.className = 'max-w-3xl mx-auto px-6 py-10 flex flex-col gap-8';
    container.appendChild(inner);

    inner.innerHTML = `
        <div class="flex flex-col gap-2">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('gym.kicker')}</div>
            <h1 class="text-3xl font-bold tracking-tight">${t('gym.title')}</h1>
            <p class="text-secondary text-sm">${t('gym.subtitle')}</p>
        </div>
        <div id="gym-status" class="text-sm text-white/70"></div>

        <section class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3" data-step="1">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('gym.step1Title')}</div>
            <p class="text-xs text-white/60 m-0">${tf('gym.step1Meta', GYM_MODELS.portrait, GYM_SETTINGS.portrait.aspect_ratio)}</p>
            <textarea id="gym-prompt-1" rows="8" class="w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs font-mono text-white/85 outline-none resize-y"></textarea>
            <div class="flex flex-wrap gap-2">
                <button id="gym-copy-1" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('gym.copyPrompt')}</button>
                <button id="gym-run-1" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('gym.confirmGenerate')}</button>
            </div>
            <div id="gym-preview-1" class="hidden"></div>
        </section>

        <section class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3" data-step="2">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('gym.step2Title')}</div>
            <p class="text-xs text-white/60 m-0">${tf('gym.step2Meta', GYM_MODELS.sheet)}</p>
            <textarea id="gym-prompt-2" rows="4" class="w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs font-mono text-white/85 outline-none resize-y"></textarea>
            <div class="flex flex-wrap gap-2">
                <button id="gym-copy-2" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('gym.copyPrompt')}</button>
                <button id="gym-run-2" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('gym.confirmGenerate')}</button>
            </div>
            <div id="gym-preview-2" class="hidden"></div>
        </section>

        <section class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3" data-step="3">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('gym.step3Title')}</div>
            <p class="text-xs text-white/60 m-0">${tf('gym.step3Meta', GYM_MODELS.video, String(GYM_SETTINGS.video.duration))}</p>
            <label class="text-xs text-white/70">${t('gym.video1Label')}
                <input id="gym-video1" type="file" accept="video/mp4,video/quicktime,video/*"
                    class="mt-1 block w-full text-xs text-white/80">
            </label>
            <div id="gym-video1-status" class="text-xs text-white/50"></div>
            <textarea id="gym-prompt-3" rows="10" class="w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs font-mono text-white/85 outline-none resize-y"></textarea>
            <div class="flex flex-wrap gap-2">
                <button id="gym-copy-3" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('gym.copyPrompt')}</button>
                <button id="gym-run-3" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('gym.confirmGenerate')}</button>
            </div>
            <div id="gym-preview-3" class="hidden"></div>
        </section>
    `;

    const statusEl = inner.querySelector('#gym-status');
    const prompt1 = inner.querySelector('#gym-prompt-1');
    const prompt2 = inner.querySelector('#gym-prompt-2');
    const prompt3 = inner.querySelector('#gym-prompt-3');
    const preview1 = inner.querySelector('#gym-preview-1');
    const preview2 = inner.querySelector('#gym-preview-2');
    const preview3 = inner.querySelector('#gym-preview-3');
    const video1Input = inner.querySelector('#gym-video1');
    const video1Status = inner.querySelector('#gym-video1-status');
    const runBtns = [
        inner.querySelector('#gym-run-1'),
        inner.querySelector('#gym-run-2'),
        inner.querySelector('#gym-run-3'),
    ];

    prompt1.value = prompts.portrait;
    prompt2.value = prompts.sheet;
    prompt3.value = prompts.video;

    const setBusy = (next) => {
        busy = next;
        runBtns.forEach((btn) => { btn.disabled = next; });
    };

    const setStatus = (msg) => {
        statusEl.textContent = msg || '';
    };

    const showImage = (el, url) => {
        if (!url) {
            el.classList.add('hidden');
            el.innerHTML = '';
            return;
        }
        el.classList.remove('hidden');
        el.innerHTML = `<img alt="" class="w-full max-h-96 object-contain rounded-lg border border-white/10" src="${url}">`;
    };

    const showVideo = (el, url) => {
        if (!url) {
            el.classList.add('hidden');
            el.innerHTML = '';
            return;
        }
        el.classList.remove('hidden');
        el.innerHTML = `<video controls class="w-full max-h-96 rounded-lg border border-white/10" src="${url}"></video>`;
    };

    const copyText = async (text) => {
        try {
            await navigator.clipboard.writeText(text);
            setStatus(t('gym.copied'));
        } catch {
            setStatus(t('gym.copyFailed'));
        }
    };

    inner.querySelector('#gym-copy-1').onclick = () => copyText(prompt1.value);
    inner.querySelector('#gym-copy-2').onclick = () => copyText(prompt2.value);
    inner.querySelector('#gym-copy-3').onclick = () => copyText(prompt3.value);

    video1Input.onchange = async () => {
        const file = video1Input.files?.[0];
        video1Url = '';
        if (!file) {
            video1Status.textContent = '';
            return;
        }
        video1Status.textContent = t('gym.uploadingVideo1');
        try {
            video1Url = await muapi.uploadFile(file);
            video1Status.textContent = tf('gym.video1Ready', video1Url);
        } catch (err) {
            video1Status.textContent = err.message || String(err);
        }
    };

    inner.querySelector('#gym-run-1').onclick = async () => {
        if (busy) return;
        if (!window.confirm(tf('gym.confirmStep', '1', GYM_MODELS.portrait))) return;
        setBusy(true);
        setStatus(t('gym.generatingPortrait'));
        try {
            const res = await muapi.generateImage({
                model: GYM_MODELS.portrait,
                prompt: prompt1.value,
                aspect_ratio: GYM_SETTINGS.portrait.aspect_ratio,
            });
            selfieUrl = res.url || '';
            if (!selfieUrl) throw new Error(t('gym.noOutput'));
            showImage(preview1, selfieUrl);
            setStatus(t('gym.portraitDone'));
        } catch (err) {
            setStatus(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    inner.querySelector('#gym-run-2').onclick = async () => {
        if (busy) return;
        if (!selfieUrl) {
            setStatus(t('gym.needSelfie'));
            return;
        }
        if (!window.confirm(tf('gym.confirmStep', '2', GYM_MODELS.sheet))) return;
        setBusy(true);
        setStatus(t('gym.generatingSheet'));
        try {
            const res = await muapi.generateI2I({
                model: GYM_MODELS.sheet,
                prompt: prompt2.value,
                images_list: [selfieUrl],
            });
            sheetUrl = res.url || '';
            if (!sheetUrl) throw new Error(t('gym.noOutput'));
            showImage(preview2, sheetUrl);
            setStatus(t('gym.sheetDone'));
        } catch (err) {
            setStatus(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    inner.querySelector('#gym-run-3').onclick = async () => {
        if (busy) return;
        if (!sheetUrl) {
            setStatus(t('gym.needSheet'));
            return;
        }
        if (!video1Url) {
            setStatus(t('gym.needVideo1'));
            return;
        }
        if (!window.confirm(tf('gym.confirmStep', '3', GYM_MODELS.video))) return;
        setBusy(true);
        setStatus(t('gym.generatingVideo'));
        try {
            const res = await muapi.generateR2V({
                model: GYM_MODELS.video,
                prompt: prompt3.value,
                images_list: [sheetUrl],
                videos_list: [video1Url],
                aspect_ratio: GYM_SETTINGS.video.aspect_ratio,
                duration: GYM_SETTINGS.video.duration,
                resolution: GYM_SETTINGS.video.resolution,
            });
            videoOutUrl = res.url || '';
            if (!videoOutUrl) throw new Error(t('gym.noOutput'));
            showVideo(preview3, videoOutUrl);
            setStatus(t('gym.videoDone'));
        } catch (err) {
            setStatus(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    setStatus(t('gym.ready'));
    return container;
}
