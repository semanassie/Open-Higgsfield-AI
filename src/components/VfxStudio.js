import { isLocalAIAvailable, localAI } from '../lib/localInferenceClient.js';
import { vork } from '../lib/vorkClient.js';
import { blender } from '../lib/blenderClient.js';
import { planBlenderScene } from '../lib/blenderPlanClient.js';
import { remotion } from '../lib/remotionClient.js';
import { planKineticBrief, planRemotionProps } from '../lib/remotionPlanClient.js';
import { TREATMENTS } from '../lib/filmBrief.js';
import { manim } from '../lib/manimClient.js';
import { planManimProps } from '../lib/manimPlanClient.js';
import { threeExport } from '../lib/threeClient.js';
import { planThreeScene } from '../lib/threePlanClient.js';
import { createThreePreview } from '../lib/threeScene.js';
import { planShaderScene } from '../lib/shaderPlanClient.js';
import { createShaderPreview } from '../lib/shaderScene.js';
import { listShaderPresetMeta } from '../lib/shaderPresets.js';
import { stubShaderPlan } from '../lib/shaderPlanParse.js';
import { shorts } from '../lib/shortsClient.js';
import { planShortsBrief } from '../lib/shortsPlanClient.js';
import { ANIMALS, stubShortsBrief } from '../lib/shortsBrief.js';
import { t, tf } from '../lib/i18n.js';

export function VfxStudio() {
    const container = document.createElement('div');
    container.className = 'w-full h-full overflow-y-auto bg-app-bg text-white';
    container.dataset.studio = 'vfx';

    const inner = document.createElement('div');
    inner.className = 'max-w-3xl mx-auto px-6 py-10 flex flex-col gap-6';
    container.appendChild(inner);

    inner.innerHTML = `
        <div class="flex flex-col gap-2">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('vfx.kicker')}</div>
            <h1 class="text-3xl font-bold tracking-tight">${t('vfx.title')}</h1>
            <p class="text-secondary text-sm">${t('vfx.subtitle')}</p>
        </div>
        <div id="vfx-status" class="text-sm text-white/70"></div>
        <div id="vfx-path" class="hidden flex gap-2"></div>
        <pre id="vfx-scene" class="text-xs leading-relaxed rounded-xl border border-white/10 bg-black/40 p-4 overflow-auto max-h-80 text-white/80"></pre>
        <div id="vfx-result" class="hidden"></div>
        <div class="flex flex-wrap gap-2">
            <button id="vfx-setup" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('vfx.setup')}</button>
            <button id="vfx-import" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('vfx.import')}</button>
            <button id="vfx-previs" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary/20 text-primary border border-primary/30">${t('vfx.previs')}</button>
            <button id="vfx-final" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('vfx.final')}</button>
            <button id="vfx-clip" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary/20 text-primary border border-primary/30">${t('vfx.clip')}</button>
            <button id="vfx-cancel" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/10 text-white/70">${t('common.cancel')}</button>
        </div>
        <div id="vfx-runpod" class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('vfx.runpodTitle')}</div>
            <p class="text-xs text-white/70 m-0">${t('vfx.runpodHint')}</p>
            <div id="vfx-runpod-balance" class="text-sm text-white/80"></div>
            <div id="vfx-runpod-keyrow" class="hidden flex gap-2"></div>
            <div id="vfx-runpod-confirm" class="hidden rounded-lg border border-white/10 bg-black/30 p-3 flex flex-col gap-2"></div>
            <div class="flex flex-wrap gap-2">
                <button id="vfx-runpod-previs" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary/20 text-primary border border-primary/30">${t('vfx.runpodPrevis')}</button>
                <button id="vfx-runpod-final" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('vfx.runpodFinal')}</button>
                <button id="vfx-runpod-clip" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary/20 text-primary border border-primary/30">${t('vfx.runpodClip')}</button>
                <button id="vfx-runpod-billing" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('vfx.runpodTopUp')}</button>
            </div>
        </div>
        <div id="vfx-blender" class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('vfx.blenderTitle')}</div>
            <p class="text-xs text-white/70 m-0">${t('vfx.blenderHint')}</p>
            <label class="text-[11px] text-white/60">${t('vfx.episodeType')}
                <select id="vfx-episode-type"
                    class="mt-1 w-full rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-white outline-none">
                    <option value="generic">${t('vfx.episodeGeneric')}</option>
                    <option value="story">${t('vfx.episodeStory')}</option>
                    <option value="ecom">${t('vfx.episodeEcom')}</option>
                </select>
            </label>
            <div id="vfx-episode-path" class="text-xs text-white/50 break-all"></div>
            <div class="flex flex-wrap gap-2">
                <button id="vfx-episode-new" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('vfx.episodeNew')}</button>
                <button id="vfx-ecom-build" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-primary/30 text-primary">${t('vfx.ecomBuild')}</button>
            </div>
            <textarea id="vfx-blender-prompt" rows="2" placeholder="${t('vfx.blenderPromptPlaceholder')}"
                class="w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-xs text-white outline-none resize-y min-h-[2.5rem]"></textarea>
            <div id="vfx-blender-status" class="text-sm text-white/80"></div>
            <div id="vfx-blender-path" class="hidden flex gap-2"></div>
            <div id="vfx-blender-confirm" class="hidden rounded-lg border border-white/10 bg-black/30 p-3 flex flex-col gap-2"></div>
            <div class="flex flex-wrap gap-2">
                <button id="vfx-blender-render" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('vfx.blenderRender')}</button>
                <button id="vfx-blender-build" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('vfx.blenderBuild')}</button>
                <button id="vfx-blender-cancel" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/10 text-white/70">${t('common.cancel')}</button>
            </div>
            <details id="vfx-blender-settings" class="rounded-lg border border-white/10 bg-black/20 p-3">
                <summary class="text-xs font-bold text-white/80 cursor-pointer">${t('vfx.blenderSettings')}</summary>
                <div class="mt-3 flex flex-col gap-2">
                    <label class="text-[11px] text-white/60">${t('vfx.blenderWidth')}
                        <input id="vfx-blender-width" type="number" min="64" max="4096" step="1"
                            class="mt-1 w-full rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-white outline-none">
                    </label>
                    <label class="text-[11px] text-white/60">${t('vfx.blenderHeight')}
                        <input id="vfx-blender-height" type="number" min="64" max="4096" step="1"
                            class="mt-1 w-full rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-white outline-none">
                    </label>
                    <label class="text-[11px] text-white/60">${t('vfx.blenderSamples')}
                        <input id="vfx-blender-samples" type="number" min="1" max="4096" step="1"
                            class="mt-1 w-full rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-white outline-none">
                    </label>
                    <button id="vfx-blender-save-settings" class="self-start px-3 py-1.5 rounded-lg text-xs font-bold bg-primary/20 text-primary border border-primary/30">${t('vfx.blenderSaveSettings')}</button>
                    <div id="vfx-blender-keyrow" class="hidden flex gap-2"></div>
                </div>
            </details>
        </div>
        <div id="vfx-remotion" class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('vfx.remotionTitle')}</div>
            <p class="text-xs text-white/70 m-0">${t('vfx.remotionHint')}</p>
            <textarea id="vfx-remotion-prompt" rows="2" placeholder="${t('vfx.remotionPromptPlaceholder')}"
                class="w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-xs text-white outline-none resize-y min-h-[2.5rem]"></textarea>
            <div id="vfx-remotion-status" class="text-sm text-white/80"></div>
            <div class="flex flex-wrap gap-2">
                <button id="vfx-remotion-render" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('vfx.remotionRender')}</button>
                <button id="vfx-remotion-cancel" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/10 text-white/70">${t('common.cancel')}</button>
            </div>
        </div>
        <div id="vfx-kinetic" class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('vfx.kineticTitle')}</div>
            <p class="text-xs text-white/70 m-0">${t('vfx.kineticHint')}</p>
            <label class="text-[11px] text-white/60">${t('vfx.kineticTreatment')}
                <select id="vfx-kinetic-treatment"
                    class="mt-1 w-full rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-white outline-none">
                    ${TREATMENTS.map((id) => `<option value="${id}">${t(`vfx.kineticTreatment.${id}`)}</option>`).join('')}
                </select>
            </label>
            <textarea id="vfx-kinetic-prompt" rows="2" placeholder="${t('vfx.kineticPromptPlaceholder')}"
                class="w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-xs text-white outline-none resize-y min-h-[2.5rem]"></textarea>
            <div id="vfx-kinetic-status" class="text-sm text-white/80"></div>
            <div id="vfx-kinetic-sheet" class="hidden grid grid-cols-2 sm:grid-cols-4 gap-2"></div>
            <div class="flex flex-wrap gap-2">
                <button id="vfx-kinetic-stills" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('vfx.kineticStills')}</button>
                <button id="vfx-kinetic-render" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('vfx.kineticRender')}</button>
                <button id="vfx-kinetic-cancel" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/10 text-white/70">${t('common.cancel')}</button>
            </div>
        </div>
        <div id="vfx-shorts" class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('vfx.shortsTitle')}</div>
            <p class="text-xs text-white/70 m-0">${t('vfx.shortsHint')}</p>
            <label class="text-[11px] text-white/60">${t('vfx.shortsAnimal')}
                <select id="vfx-shorts-animal"
                    class="mt-1 w-full rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-white outline-none">
                    ${ANIMALS.map((id) => `<option value="${id}">${t(`vfx.shortsAnimal.${id}`)}</option>`).join('')}
                </select>
            </label>
            <textarea id="vfx-shorts-prompt" rows="2" placeholder="${t('vfx.shortsPromptPlaceholder')}"
                class="w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-xs text-white outline-none resize-y min-h-[2.5rem]"></textarea>
            <div id="vfx-shorts-summary" class="text-[11px] text-white/50 whitespace-pre-wrap"></div>
            <div id="vfx-shorts-status" class="text-sm text-white/80"></div>
            <div id="vfx-shorts-sheet" class="hidden grid grid-cols-2 sm:grid-cols-4 gap-2"></div>
            <div class="flex flex-wrap gap-2">
                <button id="vfx-shorts-plan" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('vfx.shortsPlan')}</button>
                <button id="vfx-shorts-voice" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('vfx.shortsVoice')}</button>
                <button id="vfx-shorts-stills" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('vfx.shortsStills')}</button>
                <button id="vfx-shorts-render" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('vfx.shortsRender')}</button>
                <button id="vfx-shorts-cancel" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/10 text-white/70">${t('common.cancel')}</button>
            </div>
        </div>
        <div id="vfx-three" class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('vfx.threeTitle')}</div>
            <p class="text-xs text-white/70 m-0">${t('vfx.threeHint')}</p>
            <textarea id="vfx-three-prompt" rows="2" placeholder="${t('vfx.threePromptPlaceholder')}"
                class="w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-xs text-white outline-none resize-y min-h-[2.5rem]"></textarea>
            <div id="vfx-three-status" class="text-sm text-white/80"></div>
            <div id="vfx-three-canvas" class="w-full"></div>
            <div class="flex flex-wrap gap-2">
                <button id="vfx-three-plan" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('vfx.threePlan')}</button>
                <button id="vfx-three-play" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('vfx.threePlay')}</button>
                <button id="vfx-three-record" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('vfx.threeRecord')}</button>
            </div>
        </div>
        <div id="vfx-shader" class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('vfx.shaderTitle')}</div>
            <p class="text-xs text-white/70 m-0">${t('vfx.shaderHint')}</p>
            <label class="text-[11px] text-white/60">${t('vfx.shaderPreset')}
                <select id="vfx-shader-preset"
                    class="mt-1 w-full rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-white outline-none">
                    ${listShaderPresetMeta().map((p) => `<option value="${p.id}">${p.title}</option>`).join('')}
                </select>
            </label>
            <textarea id="vfx-shader-prompt" rows="2" placeholder="${t('vfx.shaderPromptPlaceholder')}"
                class="w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-xs text-white outline-none resize-y min-h-[2.5rem]"></textarea>
            <div id="vfx-shader-status" class="text-sm text-white/80"></div>
            <div id="vfx-shader-canvas" class="w-full"></div>
            <div class="flex flex-wrap gap-2">
                <button id="vfx-shader-plan" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('vfx.shaderPlan')}</button>
                <button id="vfx-shader-play" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80">${t('vfx.shaderPlay')}</button>
                <button id="vfx-shader-record" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('vfx.shaderRecord')}</button>
            </div>
        </div>
        <div id="vfx-manim" class="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-col gap-3">
            <div class="text-[11px] font-bold uppercase tracking-widest text-secondary">${t('vfx.manimTitle')}</div>
            <p class="text-xs text-white/70 m-0">${t('vfx.manimHint')}</p>
            <textarea id="vfx-manim-prompt" rows="2" placeholder="${t('vfx.manimPromptPlaceholder')}"
                class="w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-xs text-white outline-none resize-y min-h-[2.5rem]"></textarea>
            <div id="vfx-manim-status" class="text-sm text-white/80"></div>
            <div id="vfx-manim-path" class="hidden flex gap-2"></div>
            <div class="flex flex-wrap gap-2">
                <button id="vfx-manim-render" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('vfx.manimRender')}</button>
                <button id="vfx-manim-cancel" class="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/10 text-white/70">${t('common.cancel')}</button>
            </div>
        </div>
    `;

    const statusEl = inner.querySelector('#vfx-status');
    const pathRow = inner.querySelector('#vfx-path');
    const sceneEl = inner.querySelector('#vfx-scene');
    const resultEl = inner.querySelector('#vfx-result');
    const setupBtn = inner.querySelector('#vfx-setup');
    const importBtn = inner.querySelector('#vfx-import');
    const previsBtn = inner.querySelector('#vfx-previs');
    const finalBtn = inner.querySelector('#vfx-final');
    const clipBtn = inner.querySelector('#vfx-clip');
    const cancelBtn = inner.querySelector('#vfx-cancel');
    const runpodBalance = inner.querySelector('#vfx-runpod-balance');
    const runpodKeyRow = inner.querySelector('#vfx-runpod-keyrow');
    const runpodConfirm = inner.querySelector('#vfx-runpod-confirm');
    const runpodPrevis = inner.querySelector('#vfx-runpod-previs');
    const runpodFinal = inner.querySelector('#vfx-runpod-final');
    const runpodClip = inner.querySelector('#vfx-runpod-clip');
    const runpodBilling = inner.querySelector('#vfx-runpod-billing');
    const episodeTypeEl = inner.querySelector('#vfx-episode-type');
    const episodePathEl = inner.querySelector('#vfx-episode-path');
    const episodeNewBtn = inner.querySelector('#vfx-episode-new');
    const ecomBuildBtn = inner.querySelector('#vfx-ecom-build');
    const blenderPromptEl = inner.querySelector('#vfx-blender-prompt');
    const blenderStatusEl = inner.querySelector('#vfx-blender-status');
    const blenderPathRow = inner.querySelector('#vfx-blender-path');
    const blenderConfirm = inner.querySelector('#vfx-blender-confirm');
    const blenderRenderBtn = inner.querySelector('#vfx-blender-render');
    const blenderBuildBtn = inner.querySelector('#vfx-blender-build');
    const blenderCancelBtn = inner.querySelector('#vfx-blender-cancel');
    const blenderWidth = inner.querySelector('#vfx-blender-width');
    const blenderHeight = inner.querySelector('#vfx-blender-height');
    const blenderSamples = inner.querySelector('#vfx-blender-samples');
    const blenderSaveSettings = inner.querySelector('#vfx-blender-save-settings');
    const blenderKeyRow = inner.querySelector('#vfx-blender-keyrow');
    const remotionPromptEl = inner.querySelector('#vfx-remotion-prompt');
    const remotionStatusEl = inner.querySelector('#vfx-remotion-status');
    const remotionRenderBtn = inner.querySelector('#vfx-remotion-render');
    const remotionCancelBtn = inner.querySelector('#vfx-remotion-cancel');
    const kineticPromptEl = inner.querySelector('#vfx-kinetic-prompt');
    const kineticTreatmentEl = inner.querySelector('#vfx-kinetic-treatment');
    const kineticStatusEl = inner.querySelector('#vfx-kinetic-status');
    const kineticSheetEl = inner.querySelector('#vfx-kinetic-sheet');
    const kineticStillsBtn = inner.querySelector('#vfx-kinetic-stills');
    const kineticRenderBtn = inner.querySelector('#vfx-kinetic-render');
    const kineticCancelBtn = inner.querySelector('#vfx-kinetic-cancel');
    const shortsPromptEl = inner.querySelector('#vfx-shorts-prompt');
    const shortsAnimalEl = inner.querySelector('#vfx-shorts-animal');
    const shortsSummaryEl = inner.querySelector('#vfx-shorts-summary');
    const shortsStatusEl = inner.querySelector('#vfx-shorts-status');
    const shortsSheetEl = inner.querySelector('#vfx-shorts-sheet');
    const shortsPlanBtn = inner.querySelector('#vfx-shorts-plan');
    const shortsVoiceBtn = inner.querySelector('#vfx-shorts-voice');
    const shortsStillsBtn = inner.querySelector('#vfx-shorts-stills');
    const shortsRenderBtn = inner.querySelector('#vfx-shorts-render');
    const shortsCancelBtn = inner.querySelector('#vfx-shorts-cancel');
    const threePromptEl = inner.querySelector('#vfx-three-prompt');
    const threeStatusEl = inner.querySelector('#vfx-three-status');
    const threeCanvasHost = inner.querySelector('#vfx-three-canvas');
    const threePlanBtn = inner.querySelector('#vfx-three-plan');
    const threePlayBtn = inner.querySelector('#vfx-three-play');
    const threeRecordBtn = inner.querySelector('#vfx-three-record');
    const shaderPresetEl = inner.querySelector('#vfx-shader-preset');
    const shaderPromptEl = inner.querySelector('#vfx-shader-prompt');
    const shaderStatusEl = inner.querySelector('#vfx-shader-status');
    const shaderCanvasHost = inner.querySelector('#vfx-shader-canvas');
    const shaderPlanBtn = inner.querySelector('#vfx-shader-plan');
    const shaderPlayBtn = inner.querySelector('#vfx-shader-play');
    const shaderRecordBtn = inner.querySelector('#vfx-shader-record');
    const manimPromptEl = inner.querySelector('#vfx-manim-prompt');
    const manimStatusEl = inner.querySelector('#vfx-manim-status');
    const manimPathRow = inner.querySelector('#vfx-manim-path');
    const manimRenderBtn = inner.querySelector('#vfx-manim-render');
    const manimCancelBtn = inner.querySelector('#vfx-manim-cancel');
    const actionBtns = [
        setupBtn, importBtn, previsBtn, finalBtn, clipBtn,
        runpodPrevis, runpodFinal, runpodClip,
        blenderRenderBtn, blenderBuildBtn, blenderSaveSettings,
        episodeNewBtn, ecomBuildBtn,
        remotionRenderBtn, kineticStillsBtn, kineticRenderBtn,
        shortsPlanBtn, shortsVoiceBtn, shortsStillsBtn, shortsRenderBtn,
        threePlanBtn, threePlayBtn, threeRecordBtn,
        shaderPlanBtn, shaderPlayBtn, shaderRecordBtn, manimRenderBtn,
    ];

    const bridgeMode = !isLocalAIAvailable();

    let rendering = false;
    let plannedScene = null;
    let plannedRemotionProps = null;
    let plannedKineticBrief = null;
    let plannedShortsBrief = stubShortsBrief();
    let plannedManimProps = null;
    let threePreview = null;
    let shaderPreview = null;
    let plannedShaderPlan = stubShaderPlan();

    const resolveBlenderScene = async () => {
        blenderStatusEl.textContent = t('vfx.blenderPlanning');
        let fallback = null;
        try {
            fallback = await vork.getScene();
        } catch {
            fallback = null;
        }
        const planned = await planBlenderScene(blenderPromptEl.value, { fallbackScene: fallback });
        plannedScene = planned.scene;
        if (planned.source === 'llm') {
            blenderStatusEl.textContent = t('vfx.blenderPlanReady');
            sceneEl.textContent = JSON.stringify(planned.scene, null, 2);
        } else if (planned.source === 'prompt-empty') {
            blenderStatusEl.textContent = t('vfx.blenderPlanSkipped');
        } else {
            blenderStatusEl.textContent = tf(
                'vfx.blenderPlanFallback',
                planned.error || t('vfx.blenderPlanFallbackGeneric'),
            );
            sceneEl.textContent = JSON.stringify(planned.scene, null, 2);
        }
        return planned.scene;
    };

    const setBusy = (busy) => {
        rendering = busy;
        actionBtns.forEach((btn) => { btn.disabled = busy; });
    };

    const showScene = async () => {
        const scene = await vork.getScene();
        sceneEl.textContent = JSON.stringify(scene, null, 2);
    };

    const showStatus = async () => {
        const status = await vork.getStatus();
        if (status.desktopOnly) {
            statusEl.textContent = t('vfx.desktopOnly');
            return;
        }
        if (!status.found) {
            statusEl.textContent = t('vfx.binaryMissing');
            pathRow.classList.remove('hidden');
            showPlaceholder(t('vfx.binaryMissing'));
            return;
        }
        pathRow.classList.add('hidden');
        const probe = await vork.probe();
        if (!probe.ok) {
            statusEl.textContent = tf('vfx.binaryUnusable', probe.error || status.binaryPath);
            return;
        }
        statusEl.textContent = status.setupComplete
            ? `${tf('vfx.binaryFound', probe.version || status.binaryPath)} · ${t('vfx.setupDone')}`
            : tf('vfx.binaryFound', probe.version || status.binaryPath);
    };

    pathRow.innerHTML = `
        <input id="vfx-binary" type="text" placeholder="${t('vfx.pathPlaceholder')}"
            class="flex-1 rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-white outline-none">
        <button id="vfx-save-path" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('vfx.savePath')}</button>
    `;
    pathRow.querySelector('#vfx-save-path').onclick = async () => {
        const value = pathRow.querySelector('#vfx-binary').value;
        try {
            await vork.setBinaryPath(value);
            await showStatus();
        } catch (err) {
            statusEl.textContent = err.message || String(err);
        }
    };

    const showPlaceholder = (message) => {
        resultEl.innerHTML = '';
        const card = document.createElement('div');
        card.dataset.placeholder = 'render';
        card.className = 'rounded-xl border border-dashed border-white/15 bg-white/5 px-5 py-6 flex flex-col gap-2';
        const title = document.createElement('div');
        title.className = 'text-sm font-bold text-white';
        title.textContent = t('vfx.outputMissingTitle');
        const body = document.createElement('p');
        body.className = 'text-xs leading-relaxed text-white/70 m-0 whitespace-pre-wrap';
        body.textContent = message || t('vfx.outputMissing');
        card.append(title, body);
        resultEl.appendChild(card);
        resultEl.classList.remove('hidden');
    };

    const showResult = (result) => {
        if (!result || result.missing || (result.kind !== 'video' && !result.url)) {
            showPlaceholder(result?.message || t('vfx.outputMissing'));
            statusEl.textContent = result?.message || t('vfx.outputMissing');
            return;
        }
        resultEl.innerHTML = '';
        if (result.kind === 'video') {
            const video = document.createElement('video');
            video.controls = true;
            video.className = 'w-full rounded-xl border border-white/10';
            video.src = result.fileUrl;
            resultEl.appendChild(video);
            const open = document.createElement('button');
            open.className = 'mt-2 px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80';
            open.textContent = t('vfx.openClip');
            open.onclick = () => {
                if (!result.outPath) return;
                if (isLocalAIAvailable() && window.localAI?.remotion) {
                    remotion.openOutput(result.outPath);
                    return;
                }
                vork.openOutput(result.outPath);
            };
            resultEl.appendChild(open);
            statusEl.textContent = t('vfx.clipDone');
        } else {
            const img = document.createElement('img');
            img.src = result.url;
            img.alt = t('vfx.title');
            img.className = 'w-full rounded-xl border border-white/10';
            resultEl.appendChild(img);
            statusEl.textContent = t('vfx.done');
        }
        resultEl.classList.remove('hidden');
    };

    const renderJob = async (params) => {
        if (rendering && !params.remote) return;
        setBusy(true);
        runpodConfirm.classList.add('hidden');
        statusEl.textContent = t('vfx.rendering');
        resultEl.classList.add('hidden');
        try {
            const result = params.remote
                ? await vork.renderRunpod({
                    profile: params.profile,
                    output: params.output,
                    frameStart: params.frameStart,
                    frameEnd: params.frameEnd,
                })
                : await vork.render(params);
            showResult(result);
            await showScene();
            await showStatus();
            if (params.remote) await refreshRunpod();
        } catch (err) {
            const message = err.message || String(err);
            statusEl.textContent = message;
            showPlaceholder(message);
        } finally {
            setBusy(false);
        }
    };

    setupBtn.onclick = async () => {
        if (rendering) return;
        setBusy(true);
        statusEl.textContent = t('vfx.setup');
        try {
            await vork.setup();
            statusEl.textContent = t('vfx.setupDone');
            await showStatus();
        } catch (err) {
            statusEl.textContent = err.message || String(err);
        } finally {
            setBusy(false);
        }
    };
    importBtn.onclick = async () => {
        if (rendering) return;
        if (bridgeMode) {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.glb,model/gltf-binary';
            input.onchange = async () => {
                const file = input.files && input.files[0];
                if (!file) return;
                setBusy(true);
                try {
                    const imported = await vork.importGltfFile(file, file.name);
                    if (imported && imported.cancelled) {
                        statusEl.textContent = t('vfx.cancelled');
                    } else {
                        statusEl.textContent = t('vfx.imported');
                        await showScene();
                    }
                } catch (err) {
                    statusEl.textContent = err.message || String(err);
                } finally {
                    setBusy(false);
                }
            };
            input.click();
            return;
        }
        setBusy(true);
        try {
            const imported = await vork.importGltf();
            if (imported && imported.cancelled) {
                statusEl.textContent = t('vfx.cancelled');
            } else {
                statusEl.textContent = t('vfx.imported');
                await showScene();
            }
        } catch (err) {
            statusEl.textContent = err.message || String(err);
        } finally {
            setBusy(false);
        }
    };
    previsBtn.onclick = () => renderJob({ profile: 'std/previs' });
    finalBtn.onclick = () => renderJob({ profile: 'std/final' });
    clipBtn.onclick = () => renderJob({ profile: 'std/final', output: 'mp4' });
    runpodPrevis.onclick = () => askRunpod('std/previs');
    runpodFinal.onclick = () => askRunpod('std/final');
    runpodClip.onclick = () => askRunpod('std/final', 'mp4');
    cancelBtn.onclick = () => {
        vork.cancel();
        setBusy(false);
        statusEl.textContent = t('vfx.cancelled');
    };

    const progressText = (data) => {
        const seconds = Math.round((data.elapsedMs || 0) / 1000);
        const key = {
            setup: 'vfx.setupFor',
            rent: 'vfx.runpodRenting',
            wait: 'vfx.runpodWaiting',
            install: 'vfx.runpodInstalling',
            transfer: 'vfx.runpodTransfer',
            fetch: 'vfx.runpodFetch',
            shutdown: 'vfx.runpodStopping',
        }[data.task];
        if (key) return tf(key, seconds);
        return tf('vfx.renderingFor', seconds);
    };

    const showRunpodBalance = (quote) => {
        runpodBalance.classList.remove('text-amber-300');
        if (!quote || quote.ok === false) {
            runpodBalance.textContent = quote?.error || t('vfx.runpodBalanceUnknown');
            return;
        }
        const amount = `${quote.amount} ${quote.currency || 'USD'}`;
        const price = quote.hourlyPrice == null
            ? t('vfx.runpodPriceUnknown')
            : tf('vfx.runpodPrice', quote.hourlyPrice, quote.currency || 'USD');
        runpodBalance.textContent = `${tf('vfx.runpodBalance', amount)} · ${price}`;
        if (quote.low) runpodBalance.classList.add('text-amber-300');
    };

    const refreshRunpod = async () => {
        const status = await vork.runpodStatus();
        if (!status.encryptionAvailable) {
            runpodBalance.textContent = t('vfx.runpodNoEncryption');
            runpodPrevis.disabled = true;
            runpodFinal.disabled = true;
            runpodClip.disabled = true;
            runpodKeyRow.classList.add('hidden');
            return;
        }
        runpodKeyRow.classList.remove('hidden');
        if (!status.hasKey) {
            runpodBalance.textContent = t('vfx.runpodKeyMissing');
            return;
        }
        const quote = await vork.runpodQuote();
        showRunpodBalance(quote);
        if (status.publicKey && status.sshRegistered === false) {
            statusEl.textContent = t('vfx.runpodKeyUnregistered');
        }
    };

    runpodKeyRow.innerHTML = `
        <input id="vfx-runpod-key" type="password" autocomplete="off" placeholder="${t('vfx.runpodKeyPlaceholder')}"
            class="flex-1 rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-white outline-none">
        <button id="vfx-runpod-save" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('vfx.runpodSaveKey')}</button>
    `;
    runpodKeyRow.querySelector('#vfx-runpod-save').onclick = async () => {
        const value = runpodKeyRow.querySelector('#vfx-runpod-key').value;
        try {
            await vork.setRunpodKey(value);
            runpodKeyRow.querySelector('#vfx-runpod-key').value = '';
            await refreshRunpod();
        } catch (err) {
            runpodBalance.textContent = err.message || String(err);
        }
    };
    runpodBilling.onclick = async () => {
        try {
            await vork.openRunpodBilling();
            await refreshRunpod();
        } catch (err) {
            statusEl.textContent = err.message || String(err);
        }
    };

    const askRunpod = async (profile, output = 'png') => {
        if (rendering) return;
        setBusy(true);
        runpodConfirm.classList.add('hidden');
        try {
            const quote = await vork.runpodQuote();
            showRunpodBalance(quote);
            if (!quote?.ok) {
                setBusy(false);
                return;
            }
            const amount = `${quote.amount} ${quote.currency || 'USD'}`;
            const price = quote.hourlyPrice == null
                ? t('vfx.runpodPriceUnknown')
                : tf('vfx.runpodPrice', quote.hourlyPrice, quote.currency || 'USD');
            runpodConfirm.innerHTML = '';
            const line = document.createElement('p');
            line.className = `text-xs m-0 ${quote.low ? 'text-amber-300' : 'text-white/80'}`;
            line.textContent = tf('vfx.runpodConfirm', amount, price);
            const row = document.createElement('div');
            row.className = 'flex gap-2';
            const go = document.createElement('button');
            go.className = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black';
            go.textContent = t('vfx.runpodConfirmButton');
            const stop = document.createElement('button');
            stop.className = 'px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80';
            stop.textContent = t('common.cancel');
            stop.onclick = () => {
                runpodConfirm.classList.add('hidden');
                setBusy(false);
            };
            go.onclick = () => renderJob({ profile, output, remote: true });
            row.append(go, stop);
            runpodConfirm.append(line, row);
            runpodConfirm.classList.remove('hidden');
        } catch (err) {
            runpodBalance.textContent = err.message || String(err);
            setBusy(false);
        }
    };

    const blenderProgressText = (data) => {
        const seconds = Math.round((data.elapsedMs || 0) / 1000);
        const key = {
            build: 'vfx.blenderBuildingFor',
            rent: 'vfx.runpodRenting',
            wait: 'vfx.runpodWaiting',
            install: 'vfx.blenderInstalling',
            transfer: 'vfx.runpodTransfer',
            fetch: 'vfx.runpodFetch',
            shutdown: 'vfx.runpodStopping',
            render: 'vfx.renderingFor',
        }[data.task];
        if (key) return tf(key, seconds);
        return tf('vfx.renderingFor', seconds);
    };

    const fillBlenderSettings = (settings) => {
        const next = settings || { resolution: [1280, 720], samples: 64 };
        blenderWidth.value = String(next.resolution?.[0] || 1280);
        blenderHeight.value = String(next.resolution?.[1] || 720);
        blenderSamples.value = String(next.samples || 64);
    };

    const showBlenderStatus = async () => {
        const status = await blender.getStatus();
        if (status.desktopOnly) {
            blenderStatusEl.textContent = t('vfx.blenderDesktopOnly');
            blenderRenderBtn.disabled = true;
            blenderBuildBtn.disabled = true;
            return;
        }
        fillBlenderSettings(status.settings);
        if (!status.found) {
            blenderStatusEl.textContent = t('vfx.blenderBinaryMissing');
            blenderPathRow.classList.remove('hidden');
            return;
        }
        blenderPathRow.classList.add('hidden');
        const probe = await blender.probe();
        if (!probe.ok) {
            blenderStatusEl.textContent = tf('vfx.blenderBinaryUnusable', probe.error || status.binaryPath);
            return;
        }
        blenderStatusEl.textContent = tf('vfx.blenderBinaryFound', probe.version || status.binaryPath);
    };

    blenderPathRow.innerHTML = `
        <input id="vfx-blender-binary" type="text" placeholder="${t('vfx.blenderPathPlaceholder')}"
            class="flex-1 rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-white outline-none">
        <button id="vfx-blender-save-path" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('vfx.savePath')}</button>
    `;
    blenderPathRow.querySelector('#vfx-blender-save-path').onclick = async () => {
        const value = blenderPathRow.querySelector('#vfx-blender-binary').value;
        try {
            await blender.setBinaryPath(value);
            await showBlenderStatus();
        } catch (err) {
            blenderStatusEl.textContent = err.message || String(err);
        }
    };

    blenderKeyRow.innerHTML = `
        <input id="vfx-blender-runpod-key" type="password" autocomplete="off" placeholder="${t('vfx.runpodKeyPlaceholder')}"
            class="flex-1 rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-white outline-none">
        <button id="vfx-blender-runpod-save" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('vfx.runpodSaveKey')}</button>
    `;
    blenderKeyRow.querySelector('#vfx-blender-runpod-save').onclick = async () => {
        const value = blenderKeyRow.querySelector('#vfx-blender-runpod-key').value;
        try {
            await blender.setRunpodKey(value);
            blenderKeyRow.querySelector('#vfx-blender-runpod-key').value = '';
            blenderKeyRow.classList.add('hidden');
            blenderStatusEl.textContent = t('vfx.blenderKeySaved');
        } catch (err) {
            blenderStatusEl.textContent = err.message || String(err);
        }
    };

    blenderSaveSettings.onclick = async () => {
        try {
            const saved = await blender.setSettings({
                width: Number(blenderWidth.value),
                height: Number(blenderHeight.value),
                samples: Number(blenderSamples.value),
            });
            fillBlenderSettings(saved);
            blenderStatusEl.textContent = t('vfx.blenderSettingsSaved');
        } catch (err) {
            blenderStatusEl.textContent = err.message || String(err);
        }
    };

    const blenderBuildOnly = async () => {
        if (rendering) return;
        setBusy(true);
        blenderConfirm.classList.add('hidden');
        try {
            const scene = await resolveBlenderScene();
            blenderStatusEl.textContent = t('vfx.blenderBuilding');
            const built = await blender.build({ scene });
            blenderStatusEl.textContent = built.audit
                ? tf('vfx.blenderBuilt', built.audit)
                : t('vfx.blenderBuildDone');
        } catch (err) {
            blenderStatusEl.textContent = err.message || String(err);
        } finally {
            setBusy(false);
        }
    };

    const blenderRenderJob = async (scene) => {
        setBusy(true);
        blenderConfirm.classList.add('hidden');
        blenderStatusEl.textContent = t('vfx.rendering');
        resultEl.classList.add('hidden');
        try {
            const payload = scene || plannedScene || await resolveBlenderScene();
            const result = await blender.render({ scene: payload });
            showResult(result);
            if (result?.audit) {
                blenderStatusEl.textContent = `${t('vfx.done')} · ${result.audit}`;
            }
        } catch (err) {
            const message = err.message || String(err);
            blenderStatusEl.textContent = message;
            showPlaceholder(message);
        } finally {
            setBusy(false);
        }
    };

    const askBlenderRender = async () => {
        if (rendering) return;
        setBusy(true);
        blenderConfirm.classList.add('hidden');
        try {
            const scene = await resolveBlenderScene();
            const status = await blender.runpodStatus();
            if (!status.encryptionAvailable) {
                blenderStatusEl.textContent = t('vfx.runpodNoEncryption');
                setBusy(false);
                return;
            }
            if (!status.hasKey) {
                blenderKeyRow.classList.remove('hidden');
                blenderStatusEl.textContent = t('vfx.runpodKeyMissing');
                setBusy(false);
                return;
            }
            blenderKeyRow.classList.add('hidden');
            const quote = await blender.runpodQuote();
            if (!quote?.ok) {
                blenderStatusEl.textContent = quote?.error || t('vfx.runpodBalanceUnknown');
                setBusy(false);
                return;
            }
            const amount = `${quote.amount} ${quote.currency || 'USD'}`;
            const price = quote.hourlyPrice == null
                ? t('vfx.runpodPriceUnknown')
                : tf('vfx.runpodPrice', quote.hourlyPrice, quote.currency || 'USD');
            blenderConfirm.innerHTML = '';
            const line = document.createElement('p');
            line.className = `text-xs m-0 ${quote.low ? 'text-amber-300' : 'text-white/80'}`;
            line.textContent = tf('vfx.blenderConfirm', amount, price);
            const row = document.createElement('div');
            row.className = 'flex gap-2';
            const go = document.createElement('button');
            go.className = 'px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black';
            go.textContent = t('vfx.runpodConfirmButton');
            const stop = document.createElement('button');
            stop.className = 'px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-white/80';
            stop.textContent = t('common.cancel');
            stop.onclick = () => {
                blenderConfirm.classList.add('hidden');
                setBusy(false);
            };
            go.onclick = () => blenderRenderJob(scene);
            row.append(go, stop);
            blenderConfirm.append(line, row);
            blenderConfirm.classList.remove('hidden');
        } catch (err) {
            blenderStatusEl.textContent = err.message || String(err);
            setBusy(false);
        }
    };

    blenderRenderBtn.onclick = () => {
        const kind = episodeTypeEl.value;
        if (kind === 'story' || kind === 'ecom') {
            if (!window.confirm(t('vfx.confirmEpisodeRender'))) return;
        }
        askBlenderRender();
    };
    blenderBuildBtn.onclick = () => blenderBuildOnly();
    episodeNewBtn.onclick = async () => {
        const type = episodeTypeEl.value;
        if (type === 'generic') {
            blenderStatusEl.textContent = t('vfx.episodePickType');
            return;
        }
        if (!window.confirm(tf('vfx.confirmEpisodeNew', type))) return;
        blenderStatusEl.textContent = t('vfx.episodeNewRunning');
        try {
            const created = await blender.newEpisode({ type });
            episodePathEl.textContent = created.projectPath || '';
            blenderStatusEl.textContent = tf('vfx.episodeReady', type, created.projectPath || '');
        } catch (err) {
            blenderStatusEl.textContent = err.message || String(err);
        }
    };
    ecomBuildBtn.onclick = async () => {
        if (episodeTypeEl.value !== 'ecom') {
            blenderStatusEl.textContent = t('vfx.ecomBuildNeedsEcom');
            return;
        }
        if (!window.confirm(t('vfx.confirmEcomBuild'))) return;
        blenderStatusEl.textContent = t('vfx.ecomBuildRunning');
        try {
            const result = await blender.ecomBuild({});
            blenderStatusEl.textContent = result.blendPath
                ? tf('vfx.ecomBuildDone', result.blendPath)
                : JSON.stringify(result);
        } catch (err) {
            blenderStatusEl.textContent = err.message || String(err);
        }
    };
    blenderCancelBtn.onclick = () => {
        blender.cancel();
        vork.cancel();
        setBusy(false);
        blenderStatusEl.textContent = t('vfx.cancelled');
        statusEl.textContent = t('vfx.cancelled');
    };

    const showRemotionStatus = async () => {
        const status = await remotion.getStatus();
        if (status.desktopOnly) {
            remotionStatusEl.textContent = t('vfx.remotionDesktopOnly');
            remotionRenderBtn.disabled = true;
            kineticStatusEl.textContent = t('vfx.remotionDesktopOnly');
            kineticStillsBtn.disabled = true;
            kineticRenderBtn.disabled = true;
            return;
        }
        if (!status.nodeOk) {
            remotionStatusEl.textContent = t('vfx.remotionNodeMissing');
            remotionRenderBtn.disabled = true;
            kineticStatusEl.textContent = t('vfx.remotionNodeMissing');
            kineticStillsBtn.disabled = true;
            kineticRenderBtn.disabled = true;
            return;
        }
        const readyText = status.depsReady
            ? tf('vfx.remotionReady', status.nodeVersion || 'Node')
            : tf('vfx.remotionNeedsDeps', status.nodeVersion || 'Node');
        remotionStatusEl.textContent = readyText;
        kineticStatusEl.textContent = readyText;
    };

    const showShortsStatus = async () => {
        const status = await shorts.getStatus();
        if (status.desktopOnly) {
            shortsStatusEl.textContent = t('vfx.shortsDesktopOnly');
            [shortsPlanBtn, shortsVoiceBtn, shortsStillsBtn, shortsRenderBtn].forEach((b) => { b.disabled = true; });
            return;
        }
        if (!status.studioFound) {
            shortsStatusEl.textContent = t('vfx.shortsStudioMissing');
            return;
        }
        if (!status.nodeOk) {
            shortsStatusEl.textContent = t('vfx.shortsNodeMissing');
            return;
        }
        const bits = [];
        if (!status.chromeOk) bits.push(t('vfx.shortsChromeMissing'));
        if (!status.ffmpegOk) bits.push(t('vfx.shortsFfmpegMissing'));
        if (status.projectId) bits.push(tf('vfx.shortsProject', status.projectId));
        else bits.push(t('vfx.shortsNoProject'));
        shortsStatusEl.textContent = bits.join(' · ');
    };

    const summarizeShortsBrief = (brief) => {
        if (!brief) {
            shortsSummaryEl.textContent = '';
            return;
        }
        const sentenceCount = (brief.beats || []).reduce((n, b) => n + (b.sentences?.length || 0), 0);
        shortsSummaryEl.textContent = [
            `${brief.animal} · ${brief.topic}`,
            `${(brief.props || []).length} props · ${sentenceCount} sentences · ${(brief.beats || []).length} beats`,
            (brief.props || []).join(', '),
        ].join('\n');
    };

    const ensureShortsProject = async () => {
        const status = await shorts.getStatus();
        if (status.projectId && status.projectPath) return status;
        shortsStatusEl.textContent = t('vfx.shortsNewProject');
        await shorts.newProject({});
        return shorts.getStatus();
    };

    const planShorts = async () => {
        shortsStatusEl.textContent = t('vfx.shortsPlanning');
        const planned = await planShortsBrief(shortsPromptEl.value, {
            animal: shortsAnimalEl.value,
        });
        plannedShortsBrief = planned.brief;
        summarizeShortsBrief(plannedShortsBrief);
        sceneEl.textContent = JSON.stringify(plannedShortsBrief, null, 2);
        if (planned.source === 'llm') {
            shortsStatusEl.textContent = t('vfx.shortsPlanReady');
        } else if (planned.source === 'prompt-empty') {
            shortsStatusEl.textContent = t('vfx.shortsPlanSkipped');
        } else {
            shortsStatusEl.textContent = tf(
                'vfx.shortsPlanFallback',
                planned.error || t('vfx.shortsPlanFallbackGeneric'),
            );
        }
        return planned;
    };

    const showKineticSheet = (frames) => {
        if (!Array.isArray(frames) || !frames.length) {
            kineticSheetEl.classList.add('hidden');
            kineticSheetEl.innerHTML = '';
            return;
        }
        kineticSheetEl.classList.remove('hidden');
        kineticSheetEl.innerHTML = frames.map((frame) => (
            `<img src="${frame.fileUrl}" alt="f${frame.frame}" class="w-full rounded-lg border border-white/10 object-cover aspect-video" />`
        )).join('');
    };

    const planKinetic = async () => {
        const planned = await planKineticBrief(kineticPromptEl.value, {
            treatment: kineticTreatmentEl.value,
        });
        plannedKineticBrief = planned.brief;
        sceneEl.textContent = JSON.stringify(planned.brief, null, 2);
        if (planned.source === 'llm') {
            kineticStatusEl.textContent = t('vfx.kineticPlanReady');
        } else if (planned.source === 'prompt-empty') {
            kineticStatusEl.textContent = t('vfx.kineticPlanSkipped');
        } else {
            kineticStatusEl.textContent = tf(
                'vfx.kineticPlanFallback',
                planned.error || t('vfx.kineticPlanFallbackGeneric'),
            );
        }
        return planned;
    };

    remotionRenderBtn.onclick = async () => {
        if (rendering) return;
        setBusy(true);
        remotionStatusEl.textContent = t('vfx.remotionPlanning');
        resultEl.classList.add('hidden');
        try {
            const planned = await planRemotionProps(remotionPromptEl.value);
            plannedRemotionProps = planned.props;
            sceneEl.textContent = JSON.stringify(planned.props, null, 2);
            if (planned.source === 'llm') {
                remotionStatusEl.textContent = t('vfx.remotionPlanReady');
            } else if (planned.source === 'prompt-empty') {
                remotionStatusEl.textContent = t('vfx.remotionPlanSkipped');
            } else {
                remotionStatusEl.textContent = tf(
                    'vfx.remotionPlanFallback',
                    planned.error || t('vfx.remotionPlanFallbackGeneric'),
                );
            }
            remotionStatusEl.textContent = t('vfx.remotionRendering');
            const result = await remotion.render({ props: plannedRemotionProps });
            showResult(result);
            remotionStatusEl.textContent = result?.ok ? t('vfx.remotionDone') : (result?.message || t('vfx.outputMissing'));
        } catch (err) {
            remotionStatusEl.textContent = err.message || String(err);
            showPlaceholder(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };
    remotionCancelBtn.onclick = () => {
        remotion.cancel();
        setBusy(false);
        remotionStatusEl.textContent = t('vfx.cancelled');
    };

    kineticStillsBtn.onclick = async () => {
        if (rendering) return;
        setBusy(true);
        kineticStatusEl.textContent = t('vfx.kineticPlanning');
        resultEl.classList.add('hidden');
        try {
            const planned = await planKinetic();
            kineticStatusEl.textContent = t('vfx.kineticStillsRunning');
            const result = await remotion.still({
                compositionId: 'Kinetic',
                props: planned.props,
            });
            showKineticSheet(result?.frames || []);
            if (result?.sheetPath && isLocalAIAvailable() && window.localAI?.remotion) {
                remotion.openOutput(result.sheetPath);
            }
            kineticStatusEl.textContent = result?.ok
                ? tf('vfx.kineticStillsDone', (result.frames || []).length)
                : (result?.message || t('vfx.outputMissing'));
        } catch (err) {
            kineticStatusEl.textContent = err.message || String(err);
            showPlaceholder(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    kineticRenderBtn.onclick = async () => {
        if (rendering) return;
        setBusy(true);
        kineticStatusEl.textContent = t('vfx.kineticPlanning');
        resultEl.classList.add('hidden');
        try {
            const planned = await planKinetic();
            kineticStatusEl.textContent = t('vfx.kineticRendering');
            const result = await remotion.render({
                compositionId: 'Kinetic',
                props: planned.props,
            });
            showResult(result);
            kineticStatusEl.textContent = result?.ok
                ? t('vfx.kineticDone')
                : (result?.message || t('vfx.outputMissing'));
        } catch (err) {
            kineticStatusEl.textContent = err.message || String(err);
            showPlaceholder(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    kineticCancelBtn.onclick = () => {
        remotion.cancel();
        setBusy(false);
        kineticStatusEl.textContent = t('vfx.cancelled');
    };

    const showShortsSheet = (urls) => {
        if (!Array.isArray(urls) || !urls.length) {
            shortsSheetEl.classList.add('hidden');
            shortsSheetEl.innerHTML = '';
            return;
        }
        shortsSheetEl.classList.remove('hidden');
        shortsSheetEl.innerHTML = urls.map((src) => (
            `<img src="${src}" alt="still" class="w-full rounded-lg border border-white/10 object-cover aspect-[9/16]" />`
        )).join('');
    };

    shortsPlanBtn.onclick = async () => {
        if (rendering) return;
        setBusy(true);
        try {
            await planShorts();
        } catch (err) {
            shortsStatusEl.textContent = err.message || String(err);
        } finally {
            setBusy(false);
        }
    };

    shortsVoiceBtn.onclick = async () => {
        if (rendering) return;
        setBusy(true);
        resultEl.classList.add('hidden');
        try {
            await ensureShortsProject();
            if (!plannedShortsBrief) await planShorts();
            shortsStatusEl.textContent = t('vfx.shortsVoiceRunning');
            await shorts.saveBrief({ brief: plannedShortsBrief });
            await shorts.ensureDeps({});
            await shorts.voice({ brief: plannedShortsBrief });
            shortsStatusEl.textContent = t('vfx.shortsVoiceDone');
        } catch (err) {
            shortsStatusEl.textContent = err.message || String(err);
            showPlaceholder(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    shortsStillsBtn.onclick = async () => {
        if (rendering) return;
        setBusy(true);
        resultEl.classList.add('hidden');
        try {
            await ensureShortsProject();
            if (!plannedShortsBrief) await planShorts();
            shortsStatusEl.textContent = t('vfx.shortsStillsRunning');
            await shorts.saveBrief({ brief: plannedShortsBrief });
            const result = await shorts.stills({ brief: plannedShortsBrief });
            showShortsSheet(result?.sheetUrls || []);
            shortsStatusEl.textContent = result?.ok
                ? tf('vfx.shortsStillsDone', (result.frames || []).length)
                : (result?.message || t('vfx.outputMissing'));
        } catch (err) {
            shortsStatusEl.textContent = err.message || String(err);
            showPlaceholder(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    shortsRenderBtn.onclick = async () => {
        if (rendering) return;
        setBusy(true);
        resultEl.classList.add('hidden');
        try {
            await ensureShortsProject();
            if (!plannedShortsBrief) await planShorts();
            shortsStatusEl.textContent = t('vfx.shortsVoiceRunning');
            await shorts.saveBrief({ brief: plannedShortsBrief });
            await shorts.voice({ brief: plannedShortsBrief });
            shortsStatusEl.textContent = t('vfx.shortsRendering');
            const result = await shorts.render({ brief: plannedShortsBrief });
            if (result?.fileUrl) {
                showResult({ ok: true, fileUrl: result.fileUrl, outPath: result.videoPath });
            } else {
                showPlaceholder(result?.message || t('vfx.outputMissing'));
            }
            shortsStatusEl.textContent = result?.ok
                ? t('vfx.shortsDone')
                : (result?.message || t('vfx.outputMissing'));
            if (result?.videoPath) shorts.openOutput(result.videoPath);
        } catch (err) {
            shortsStatusEl.textContent = err.message || String(err);
            showPlaceholder(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    shortsCancelBtn.onclick = () => {
        shorts.cancel();
        setBusy(false);
        shortsStatusEl.textContent = t('vfx.cancelled');
    };

    summarizeShortsBrief(plannedShortsBrief);

    try {
        threePreview = createThreePreview(threeCanvasHost);
        threeStatusEl.textContent = t('vfx.threeReady');
    } catch (err) {
        threeStatusEl.textContent = err.message || String(err);
        threePlanBtn.disabled = true;
        threePlayBtn.disabled = true;
        threeRecordBtn.disabled = true;
    }

    try {
        shaderPreview = createShaderPreview(shaderCanvasHost, plannedShaderPlan);
        shaderPresetEl.value = plannedShaderPlan.presetId;
        shaderStatusEl.textContent = t('vfx.shaderReady');
    } catch (err) {
        shaderStatusEl.textContent = err.message || String(err);
        shaderPlanBtn.disabled = true;
        shaderPlayBtn.disabled = true;
        shaderRecordBtn.disabled = true;
        shaderPresetEl.disabled = true;
    }

    const applyShaderPlan = (plan) => {
        plannedShaderPlan = plan;
        shaderPresetEl.value = plan.presetId;
        if (!shaderPreview) return;
        try {
            shaderPreview.setPlan(plan);
            sceneEl.textContent = JSON.stringify(plan, null, 2);
        } catch (err) {
            shaderStatusEl.textContent = err.message || String(err);
        }
    };

    shaderPresetEl.onchange = () => {
        const plan = stubShaderPlan(shaderPresetEl.value);
        plan.durationSec = plannedShaderPlan?.durationSec || plan.durationSec;
        applyShaderPlan(plan);
        shaderStatusEl.textContent = tf('vfx.shaderPresetLoaded', plan.presetId);
    };

    threePlanBtn.onclick = async () => {
        if (rendering || !threePreview) return;
        threeStatusEl.textContent = t('vfx.threePlanning');
        try {
            const planned = await planThreeScene(threePromptEl.value);
            threePreview.setScene(planned.scene);
            sceneEl.textContent = JSON.stringify(planned.scene, null, 2);
            if (planned.source === 'llm') {
                threeStatusEl.textContent = t('vfx.threePlanReady');
            } else if (planned.source === 'prompt-empty') {
                threeStatusEl.textContent = t('vfx.threePlanSkipped');
            } else {
                threeStatusEl.textContent = tf(
                    'vfx.threePlanFallback',
                    planned.error || t('vfx.threePlanFallbackGeneric'),
                );
            }
        } catch (err) {
            threeStatusEl.textContent = err.message || String(err);
        }
    };
    threePlayBtn.onclick = () => {
        if (!threePreview) return;
        threePreview.play();
        threeStatusEl.textContent = t('vfx.threePlaying');
    };
    threeRecordBtn.onclick = async () => {
        if (rendering || !threePreview) return;
        setBusy(true);
        threeStatusEl.textContent = t('vfx.threeRecording');
        resultEl.classList.add('hidden');
        try {
            const blob = await threePreview.startRecording();
            const buffer = new Uint8Array(await blob.arrayBuffer());
            let binary = '';
            const chunk = 0x8000;
            for (let i = 0; i < buffer.length; i += chunk) {
                binary += String.fromCharCode(...buffer.subarray(i, i + chunk));
            }
            const base64 = btoa(binary);
            const exportStatus = await threeExport.getStatus();
            if (exportStatus.desktopOnly) {
                const url = URL.createObjectURL(blob);
                showResult({ kind: 'video', fileUrl: url, outPath: '' });
                threeStatusEl.textContent = t('vfx.threeDesktopOnly');
                return;
            }
            const result = await threeExport.saveRecording({ base64: `data:video/webm;base64,${base64}` });
            showResult(result);
            threeStatusEl.textContent = result.converted
                ? t('vfx.threeSavedMp4')
                : t('vfx.threeSavedWebm');
        } catch (err) {
            threeStatusEl.textContent = err.message || String(err);
            showPlaceholder(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    shaderPlanBtn.onclick = async () => {
        if (rendering || !shaderPreview) return;
        shaderStatusEl.textContent = t('vfx.shaderPlanning');
        try {
            const planned = await planShaderScene(shaderPromptEl.value);
            applyShaderPlan(planned.plan);
            if (planned.source === 'llm') {
                shaderStatusEl.textContent = t('vfx.shaderPlanReady');
            } else if (planned.source === 'prompt-empty') {
                shaderStatusEl.textContent = t('vfx.shaderPlanSkipped');
            } else {
                shaderStatusEl.textContent = tf(
                    'vfx.shaderPlanFallback',
                    planned.error || t('vfx.shaderPlanFallbackGeneric'),
                );
            }
        } catch (err) {
            shaderStatusEl.textContent = err.message || String(err);
        }
    };
    shaderPlayBtn.onclick = () => {
        if (!shaderPreview) return;
        shaderPreview.play();
        shaderStatusEl.textContent = t('vfx.shaderPlaying');
    };
    shaderRecordBtn.onclick = async () => {
        if (rendering || !shaderPreview) return;
        setBusy(true);
        shaderStatusEl.textContent = t('vfx.shaderRecording');
        resultEl.classList.add('hidden');
        try {
            const blob = await shaderPreview.startRecording();
            const buffer = new Uint8Array(await blob.arrayBuffer());
            let binary = '';
            const chunk = 0x8000;
            for (let i = 0; i < buffer.length; i += chunk) {
                binary += String.fromCharCode(...buffer.subarray(i, i + chunk));
            }
            const base64 = btoa(binary);
            const exportStatus = await threeExport.getStatus();
            if (exportStatus.desktopOnly) {
                const url = URL.createObjectURL(blob);
                showResult({ kind: 'video', fileUrl: url, outPath: '' });
                shaderStatusEl.textContent = t('vfx.shaderDesktopOnly');
                return;
            }
            const result = await threeExport.saveRecording({ base64: `data:video/webm;base64,${base64}` });
            showResult(result);
            shaderStatusEl.textContent = result.converted
                ? t('vfx.shaderSavedMp4')
                : t('vfx.shaderSavedWebm');
        } catch (err) {
            shaderStatusEl.textContent = err.message || String(err);
            showPlaceholder(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };

    const showManimStatus = async () => {
        const status = await manim.getStatus();
        if (status.desktopOnly) {
            manimStatusEl.textContent = t('vfx.manimDesktopOnly');
            manimRenderBtn.disabled = true;
            return;
        }
        if (!status.found) {
            manimStatusEl.textContent = t('vfx.manimBinaryMissing');
            manimPathRow.classList.remove('hidden');
            manimRenderBtn.disabled = true;
            return;
        }
        manimPathRow.classList.add('hidden');
        const probe = await manim.probe();
        if (!probe.ok) {
            manimStatusEl.textContent = tf('vfx.manimBinaryUnusable', probe.error || status.binaryPath);
            manimRenderBtn.disabled = true;
            return;
        }
        manimRenderBtn.disabled = false;
        manimStatusEl.textContent = tf('vfx.manimBinaryFound', probe.version || status.binaryPath);
    };

    manimPathRow.innerHTML = `
        <input id="vfx-manim-binary" type="text" placeholder="${t('vfx.manimPathPlaceholder')}"
            class="flex-1 rounded-lg bg-white/5 border border-white/10 px-3 py-1.5 text-xs text-white outline-none">
        <button id="vfx-manim-save-path" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-black">${t('vfx.savePath')}</button>
    `;
    manimPathRow.querySelector('#vfx-manim-save-path').onclick = async () => {
        const value = manimPathRow.querySelector('#vfx-manim-binary').value;
        try {
            await manim.setBinaryPath(value);
            await showManimStatus();
        } catch (err) {
            manimStatusEl.textContent = err.message || String(err);
        }
    };

    manimRenderBtn.onclick = async () => {
        if (rendering) return;
        setBusy(true);
        manimStatusEl.textContent = t('vfx.manimPlanning');
        resultEl.classList.add('hidden');
        try {
            const planned = await planManimProps(manimPromptEl.value);
            plannedManimProps = planned.props;
            sceneEl.textContent = JSON.stringify(planned.props, null, 2);
            if (planned.source === 'llm') {
                manimStatusEl.textContent = t('vfx.manimPlanReady');
            } else if (planned.source === 'prompt-empty') {
                manimStatusEl.textContent = t('vfx.manimPlanSkipped');
            } else {
                manimStatusEl.textContent = tf(
                    'vfx.manimPlanFallback',
                    planned.error || t('vfx.manimPlanFallbackGeneric'),
                );
            }
            manimStatusEl.textContent = t('vfx.manimRendering');
            const result = await manim.render({ props: plannedManimProps });
            showResult(result);
            manimStatusEl.textContent = result?.ok ? t('vfx.manimDone') : (result?.message || t('vfx.outputMissing'));
        } catch (err) {
            manimStatusEl.textContent = err.message || String(err);
            showPlaceholder(err.message || String(err));
        } finally {
            setBusy(false);
        }
    };
    manimCancelBtn.onclick = () => {
        manim.cancel();
        setBusy(false);
        manimStatusEl.textContent = t('vfx.cancelled');
    };

    const codeVideoProgressText = (data) => {
        const seconds = Math.round((data.elapsedMs || 0) / 1000);
        if (data.task === 'deps') return tf('vfx.remotionInstalling', seconds);
        return tf('vfx.renderingFor', seconds);
    };

    const onVorkProgress = (data) => {
        if (data?.engine === 'blender') {
            if (data.status === 'done' || data.status === 'idle') return;
            blenderStatusEl.textContent = blenderProgressText(data);
            return;
        }
        if (data?.engine === 'remotion') {
            if (data.status === 'done' || data.status === 'idle') return;
            const text = data.task === 'still'
                ? tf('vfx.kineticStillsProgress', Math.round((data.progress || 0) * 100))
                : codeVideoProgressText(data);
            remotionStatusEl.textContent = text;
            kineticStatusEl.textContent = text;
            return;
        }
        if (data?.engine === 'manim') {
            if (data.status === 'done' || data.status === 'idle') return;
            manimStatusEl.textContent = codeVideoProgressText(data);
            return;
        }
        if (data?.engine !== 'vork') return;
        if (data.status === 'done' || data.status === 'idle') return;
        statusEl.textContent = progressText(data);
    };
    const offProgress = bridgeMode
        ? (() => {
            const offVork = vork.watchProgress(onVorkProgress);
            const offBlender = blender.watchProgress(onVorkProgress);
            return () => { offVork(); offBlender(); };
        })()
        : localAI.onProgress(onVorkProgress);

    const detach = new MutationObserver(() => {
        if (container.isConnected) return;
        offProgress();
        threePreview?.dispose();
        threePreview = null;
        shaderPreview?.dispose();
        shaderPreview = null;
        detach.disconnect();
    });
    queueMicrotask(() => {
        const parent = container.parentElement;
        if (parent) detach.observe(parent, { childList: true });
    });

    showStatus().catch((err) => { statusEl.textContent = err.message || String(err); });
    showScene().catch(() => { sceneEl.textContent = ''; });
    refreshRunpod().catch((err) => { runpodBalance.textContent = err.message || String(err); });
    showBlenderStatus().catch((err) => { blenderStatusEl.textContent = err.message || String(err); });
    showRemotionStatus().catch((err) => { remotionStatusEl.textContent = err.message || String(err); });
    showShortsStatus().catch((err) => { shortsStatusEl.textContent = err.message || String(err); });
    showManimStatus().catch((err) => { manimStatusEl.textContent = err.message || String(err); });

    return container;
}
