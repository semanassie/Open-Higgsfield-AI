// Pure long-horizon helpers (no Vite assets). Safe for Node tests.

export const LH_DEFAULT_MODEL_ID = 'gemini-4-carbon';
export const LH_CHEAP_MODEL_ID = 'gemini-3-8-flash';

export const LH_STEPS = Object.freeze(['plan', 'verify', 'reflect']);

/**
 * Extract a fenced prompt block from prompts.md text.
 * @param {string} md
 * @param {'plan'|'verify'|'reflect'} id
 */
export function extractPrompt(md, id) {
    const start = `<!-- prompt:${id} -->`;
    const end = `<!-- /prompt:${id} -->`;
    const i = md.indexOf(start);
    const j = md.indexOf(end);
    if (i === -1 || j === -1 || j <= i) {
        throw new Error(`long-horizon prompt "${id}" not found in prompts.md`);
    }
    return md.slice(i + start.length, j).trim();
}

export function getLongHorizonPrompts(md) {
    if (typeof md !== 'string' || !md.trim()) {
        throw new Error('prompts.md content is required');
    }
    return {
        plan: extractPrompt(md, 'plan'),
        verify: extractPrompt(md, 'verify'),
        reflect: extractPrompt(md, 'reflect'),
    };
}

function section(title, body) {
    const text = typeof body === 'string' ? body.trim() : '';
    if (!text) return `## ${title}\n\n(none)\n`;
    return `## ${title}\n\n${text}\n`;
}

/**
 * @param {string} template
 * @param {{ goal?: string }} ctx
 */
export function buildPlanPrompt(template, ctx = {}) {
    const goal = typeof ctx.goal === 'string' ? ctx.goal.trim() : '';
    if (!goal) throw new Error('Goal is required for plan');
    return `${template}\n\n${section('GOAL', goal)}`.trim();
}

/**
 * @param {string} template
 * @param {{ goal?: string, plan?: string, evidence?: string }} ctx
 */
export function buildVerifyPrompt(template, ctx = {}) {
    const goal = typeof ctx.goal === 'string' ? ctx.goal.trim() : '';
    const plan = typeof ctx.plan === 'string' ? ctx.plan.trim() : '';
    if (!goal) throw new Error('Goal is required for verify');
    if (!plan) throw new Error('Plan output is required for verify');
    const evidence = typeof ctx.evidence === 'string' ? ctx.evidence.trim() : '';
    return `${template}\n\n${section('GOAL', goal)}${section('PLAN', plan)}${section('EVIDENCE', evidence)}`.trim();
}

/**
 * @param {string} template
 * @param {{ goal?: string, plan?: string, verify?: string, notes?: string }} ctx
 */
export function buildReflectPrompt(template, ctx = {}) {
    const goal = typeof ctx.goal === 'string' ? ctx.goal.trim() : '';
    const plan = typeof ctx.plan === 'string' ? ctx.plan.trim() : '';
    const verify = typeof ctx.verify === 'string' ? ctx.verify.trim() : '';
    if (!goal) throw new Error('Goal is required for reflect');
    if (!plan) throw new Error('Plan output is required for reflect');
    if (!verify) throw new Error('Verify output is required for reflect');
    const notes = typeof ctx.notes === 'string' ? ctx.notes.trim() : '';
    return `${template}\n\n${section('GOAL', goal)}${section('PLAN', plan)}${section('VERIFY', verify)}${section('NOTES', notes)}`.trim();
}

export function resolveModelId(modelId) {
    const id = typeof modelId === 'string' ? modelId.trim() : '';
    return id || LH_DEFAULT_MODEL_ID;
}
