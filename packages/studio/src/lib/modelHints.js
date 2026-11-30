/**
 * Model picking tips + negative presets (from fofr Nano Banana guides).
 */

/** @typedef {{ id: string, label: string, items: string[] }} NegativePreset */

/** @type {NegativePreset[]} */
export const NEGATIVE_PRESETS = [
  {
    id: "no-date-stamp",
    label: "No date stamp",
    items: ["date stamp", "timestamp", "watermark corner text"],
  },
  {
    id: "no-text",
    label: "No text",
    items: ["text", "letters", "typography", "caption", "logo text"],
  },
  {
    id: "not-rustic",
    label: "Not rustic",
    items: ["rustic", "aged", "vintage wash", "sepia", "worn texture"],
  },
  {
    id: "clean-photo",
    label: "Clean photo",
    items: [
      "blurry",
      "low resolution",
      "overexposed",
      "heavy makeup",
      "deformed hands",
      "extra fingers",
    ],
  },
  {
    id: "digital-asset",
    label: "Digital asset",
    items: [
      "paper texture",
      "photo of a screen",
      "mockup on t-shirt",
      "framed print",
      "physical product photo",
    ],
  },
];

/**
 * @param {string} id
 * @returns {NegativePreset | null}
 */
export function getNegativePreset(id) {
  return NEGATIVE_PRESETS.find((p) => p.id === id) || null;
}

/**
 * Append negative lines to a prompt without duplicating.
 * @param {string} prompt
 * @param {string[]} negatives
 */
export function appendNegatives(prompt, negatives) {
  const base = String(prompt || "").trim();
  const clean = (negatives || [])
    .map((n) => String(n || "").trim())
    .filter(Boolean);
  if (!clean.length) return base;
  const existing = base.toLowerCase();
  const toAdd = clean.filter((n) => !existing.includes(n.toLowerCase()));
  if (!toAdd.length) return base;
  const block = `Avoid: ${toAdd.join(", ")}`;
  return base ? `${base}\n\n${block}` : block;
}

/** @type {Record<string, { title: string, tip: string, prefer?: string, vs?: string }>} */
const HINTS = {
  "nano-banana-2": {
    title: "Nano Banana 2",
    tip: "Faster & ~half the cost of Pro. More vibrant/contrasty — great for design, social, and speed. Prefer Pro for muted photoreal landscapes.",
    prefer: "speed/cost",
    vs: "nano-banana-pro",
  },
  "nano-banana-2-1": {
    title: "Nano Banana 2.1",
    tip: "Latest Flash image model — fast, strong text, up to 4K. Use for volume; switch to Pro when you need earthy realism.",
    prefer: "speed/fidelity balance",
    vs: "nano-banana-pro",
  },
  "nano-banana-2-lite": {
    title: "Nano Banana 2 Lite",
    tip: "Cheapest/fastest Banana (~4s). Best for drafts and ideation; refine heroes on Pro or 2.",
    prefer: "drafts",
    vs: "nano-banana-2",
  },
  "nano-banana-pro": {
    title: "Nano Banana Pro",
    tip: "Muted, earthy, more photoreal. Better for landscapes, subtle skin, and when Pro's 'photo of a design' habit is OK. Use 'clean white background' for flat design assets.",
    prefer: "photoreal/quality",
    vs: "nano-banana-2",
  },
  "nano-banana": {
    title: "Nano Banana",
    tip: "Original Banana — solid generalist. Prefer 2 for speed/cost or Pro for realism.",
    prefer: "general",
    vs: "nano-banana-2",
  },
  "nano-banana-2-edit": {
    title: "Nano Banana 2 Edit",
    tip: "Up to 14 refs, fast edits. Prefer Pro Edit when identity/texture fidelity matters more than speed.",
    prefer: "multi-ref speed",
    vs: "nano-banana-pro-edit",
  },
  "nano-banana-pro-edit": {
    title: "Nano Banana Pro Edit",
    tip: "Higher fidelity edits & character consistency. Give 2–5 varied refs (close-up, full body, pose, expression).",
    prefer: "identity fidelity",
    vs: "nano-banana-2-edit",
  },
  "nano-banana-edit": {
    title: "Nano Banana Edit",
    tip: "Multi-image edit (up to 10). Good default; try 2 Edit for newer Flash quality.",
    prefer: "general edit",
    vs: "nano-banana-2-edit",
  },
};

/**
 * @param {string} modelId
 * @returns {{ title: string, tip: string, prefer?: string, vs?: string } | null}
 */
export function getModelHint(modelId) {
  if (!modelId) return null;
  if (HINTS[modelId]) return HINTS[modelId];
  // Soft match family prefixes
  const key = Object.keys(HINTS).find((k) => modelId.startsWith(k));
  return key ? HINTS[key] : null;
}
