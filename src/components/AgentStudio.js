import { muapi } from '../lib/muapi.js';
import { llmModels, llmOptionLabel } from '../lib/llmModels.js';
import {
    LH_DEFAULT_MODEL_ID,
    buildPlanPrompt,
    buildReflectPrompt,
    buildVerifyPrompt,
    getLongHorizonPrompts,
    resolveModelId,
} from '../lib/longHorizon.js';
import { t, tf } from '../lib/i18n.js';

export function AgentStudio() {
    const container = document.createElement('div');
    container.className = 'w-full h-full overflow-y-auto bg-app-bg text-white';
    container.dataset.studio = 'agents';

    const templates = getLongHorizonPrompts();
    let busy = false;
    let modelId = LH_DEFAULT_MODEL_ID;

    const inner = document.createElement('div');
    inner.className = 'max-w-3xl mx-auto px-6 py-10 flex flex-col gap-8';
    container.appendChild(inner);

    const modelOptions = (Array.isArray(llmModels) ? llmModels : [])
        .map((m) => `<option value="${m.id}"${m.id === LH_DEFAULT_MODEL_ID ? ' selected' : ''}>${llmOptionLabel(m)}</option>`)
        .join('');

    inner.innerHTML = `
        <div class="flex flex-col gap-2">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('agents.kicker')}</div>
            <h1 class="text-3xl font-bold tracking-tight">${t('agents.title')}</h1>
            <p class="text-secondary text-sm">${t('agents.subtitle')}</p>
            <a href="${t('agents.webUrl')}" target="_blank" rel="noopener noreferrer"
                class="text-xs text-primary underline w-fit">${t('agents.webLink')}</a>
        </div>
        <div id="lh-status" class="text-sm text-white/70"></div>

        <section class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3">
            <label class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('agents.goalLabel')}
                <textarea id="lh-goal" rows="4"
                    class="mt-2 w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-sm text-white/85 outline-none resize-y"
                    placeholder="${t('agents.goalPlaceholder')}"></textarea>
            </label>
            <label class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('agents.modelLabel')}
                <select id="lh-model"
                    class="mt-2 w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-sm text-white/85 outline-none">
                    ${modelOptions}
                </select>
            </label>
            <p class="text-xs text-white/50 m-0">${t('agents.modelHint')}</p>
        </section>

        <section class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3" data-step="plan">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('agents.stepPlan')}</div>
            <p class="text-xs text-white/60 m-0">${t('agents.stepPlanMeta')}</p>
            <div class="flex flex-wrap gap-2">
                <button id="lh-run-plan" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('agents.confirmGenerate')}</button>
                <button id="lh-copy-plan" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('agents.copy')}</button>
            </div>
            <textarea id="lh-out-plan" rows="10"
                class="w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs font-mono text-white/85 outline-none resize-y"
                placeholder="${t('agents.planPlaceholder')}"></textarea>
        </section>

        <section class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3" data-step="verify">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('agents.stepVerify')}</div>
            <p class="text-xs text-white/60 m-0">${t('agents.stepVerifyMeta')}</p>
            <label class="text-xs text-white/70">${t('agents.evidenceLabel')}
                <textarea id="lh-evidence" rows="3"
                    class="mt-1 w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs font-mono text-white/85 outline-none resize-y"
                    placeholder="${t('agents.evidencePlaceholder')}"></textarea>
            </label>
            <div class="flex flex-wrap gap-2">
                <button id="lh-run-verify" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('agents.confirmGenerate')}</button>
                <button id="lh-copy-verify" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('agents.copy')}</button>
            </div>
            <textarea id="lh-out-verify" rows="10"
                class="w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs font-mono text-white/85 outline-none resize-y"
                placeholder="${t('agents.verifyPlaceholder')}"></textarea>
        </section>

        <section class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3" data-step="reflect">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('agents.stepReflect')}</div>
            <p class="text-xs text-white/60 m-0">${t('agents.stepReflectMeta')}</p>
            <label class="text-xs text-white/70">${t('agents.notesLabel')}
                <textarea id="lh-notes" rows="2"
                    class="mt-1 w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs font-mono text-white/85 outline-none resize-y"
                    placeholder="${t('agents.notesPlaceholder')}"></textarea>
            </label>
            <div class="flex flex-wrap gap-2">
                <button id="lh-run-reflect" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('agents.confirmGenerate')}</button>
                <button id="lh-copy-reflect" type="button" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('agents.copy')}</button>
            </div>
            <textarea id="lh-out-reflect" rows="10"
                class="w-full rounded-lg bg-black/40 border border-white/10 px-3 py-2 text-xs font-mono text-white/85 outline-none resize-y"
                placeholder="${t('agents.reflectPlaceholder')}"></textarea>
        </section>
    `;

    const statusEl = inner.querySelector('#lh-status');
    const goalEl = inner.querySelector('#lh-goal');
    const modelEl = inner.querySelector('#lh-model');
    const evidenceEl = inner.querySelector('#lh-evidence');
    const notesEl = inner.querySelector('#lh-notes');
    const outPlan = inner.querySelector('#lh-out-plan');
    const outVerify = inner.querySelector('#lh-out-verify');
    const outReflect = inner.querySelector('#lh-out-reflect');
    const runBtns = [
        inner.querySelector('#lh-run-plan'),
        inner.querySelector('#lh-run-verify'),
        inner.querySelector('#lh-run-reflect'),
    ];

    const setBusy = (next) => {
        busy = next;
        runBtns.forEach((btn) => { btn.disabled = next; });
    };

    const setStatus = (msg) => {
        statusEl.textContent = msg || '';
    };

    const copyText = async (text) => {
        try {
            await navigator.clipboard.writeText(text || '');
            setStatus(t('agents.copied'));
        } catch {
            setStatus(t('agents.copyFailed'));
        }
    };

    modelEl.onchange = () => {
        modelId = resolveModelId(modelEl.value);
    };

    inner.querySelector('#lh-copy-plan').onclick = () => copyText(outPlan.value);
    inner.querySelector('#lh-copy-verify').onclick = () => copyText(outVerify.value);
    inner.querySelector('#lh-copy-reflect').onclick = () => copyText(outReflect.value);

    inner.querySelector('#lh-run-plan').onclick = async () => {
        if (busy) return;
        const goal = goalEl.value.trim();
        if (!goal) {
            setStatus(t('agents.needGoal'));
            return;
        }
        modelId = resolveModelId(modelEl.value);
        if (!window.confirm(tf('agents.confirmStep', 'Plan', modelId))) return;
        setBusy(true);
        setStatus(t('agents.runningPlan'));
        try {
            const prompt = buildPlanPrompt(templates.plan, { goal });
            const text = await muapi.callLLM(prompt, {
                modelId,
                useCase: 'long_horizon_plan',
            });
            outPlan.value = text;
            setStatus(t('agents.planDone'));
        } catch (err) {
            setStatus(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    inner.querySelector('#lh-run-verify').onclick = async () => {
        if (busy) return;
        const goal = goalEl.value.trim();
        const plan = outPlan.value.trim();
        if (!goal) {
            setStatus(t('agents.needGoal'));
            return;
        }
        if (!plan) {
            setStatus(t('agents.needPlan'));
            return;
        }
        modelId = resolveModelId(modelEl.value);
        if (!window.confirm(tf('agents.confirmStep', 'Verify', modelId))) return;
        setBusy(true);
        setStatus(t('agents.runningVerify'));
        try {
            const prompt = buildVerifyPrompt(templates.verify, {
                goal,
                plan,
                evidence: evidenceEl.value,
            });
            const text = await muapi.callLLM(prompt, {
                modelId,
                useCase: 'long_horizon_verify',
            });
            outVerify.value = text;
            setStatus(t('agents.verifyDone'));
        } catch (err) {
            setStatus(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    inner.querySelector('#lh-run-reflect').onclick = async () => {
        if (busy) return;
        const goal = goalEl.value.trim();
        const plan = outPlan.value.trim();
        const verify = outVerify.value.trim();
        if (!goal) {
            setStatus(t('agents.needGoal'));
            return;
        }
        if (!plan) {
            setStatus(t('agents.needPlan'));
            return;
        }
        if (!verify) {
            setStatus(t('agents.needVerify'));
            return;
        }
        modelId = resolveModelId(modelEl.value);
        if (!window.confirm(tf('agents.confirmStep', 'Reflect', modelId))) return;
        setBusy(true);
        setStatus(t('agents.runningReflect'));
        try {
            const prompt = buildReflectPrompt(templates.reflect, {
                goal,
                plan,
                verify,
                notes: notesEl.value,
            });
            const text = await muapi.callLLM(prompt, {
                modelId,
                useCase: 'long_horizon_reflect',
            });
            outReflect.value = text;
            setStatus(t('agents.reflectDone'));
        } catch (err) {
            setStatus(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    setStatus(t('agents.ready'));
    return container;
}
