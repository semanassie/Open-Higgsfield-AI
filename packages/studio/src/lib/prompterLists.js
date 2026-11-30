/**
 * Prompter-style [list.key] token expansion (inspired by prompter.fofr.ai).
 */

/** @type {Record<string, string[]>} */
export const PROMPTER_LISTS = {
  "animal.all": [
    "giraffe", "lion", "wolf", "fox", "owl", "raven", "tiger", "bear",
    "deer", "eagle", "snake", "cat", "dog", "horse", "rabbit", "otter",
  ],
  "animal.mythic": [
    "dragon", "phoenix", "griffin", "unicorn", "kraken", "kitsune", "basilisk",
  ],
  "style.all": [
    "cinematic still", "editorial photograph", "oil painting", "watercolor",
    "anime key visual", "pixel art", "3D render", "charcoal sketch",
    "polaroid snapshot", "fashion campaign",
  ],
  "style.photo": [
    "35mm film photograph", "medium-format studio photo", "documentary candid",
    "macro photograph", "street photography", "golden-hour portrait",
  ],
  "lighting.all": [
    "soft window light", "harsh noon sun", "neon night glow", "rim light",
    "volumetric god rays", "candlelight", "overcast softbox", "bioluminescent glow",
  ],
  "mood.all": [
    "melancholic", "hopeful", "tense", "playful", "serene", "ominous",
    "nostalgic", "euphoric", "lonely", "intimate",
  ],
  "camera.all": [
    "24mm wide angle", "35mm", "50mm", "85mm portrait", "100mm macro",
    "anamorphic lens flare", "tilt-shift miniature look",
  ],
  "color.all": [
    "muted earth tones", "teal and orange grade", "pastel palette",
    "high-contrast monochrome", "saturated primary colors", "desaturated cool blues",
  ],
  "weather.all": [
    "light rain", "heavy fog", "fresh snowfall", "dust storm", "clear blue sky",
    "storm clouds", "golden sunset haze",
  ],
  "era.all": [
    "1970s", "1980s", "1990s", "Y2K", "Victorian", "cyberpunk future", "medieval",
  ],
  "material.all": [
    "brushed metal", "weathered wood", "frosted glass", "velvet", "concrete",
    "marble", "ceramic glaze", "iridescent plastic",
  ],
  "pose.all": [
    "three-quarter turn", "looking over shoulder", "hands in pockets",
    "mid-stride walking", "seated contemplative", "arms crossed",
  ],
};

/**
 * @returns {string[]}
 */
export function listPrompterKeys() {
  return Object.keys(PROMPTER_LISTS).sort();
}

/**
 * @param {string} key
 * @returns {string[]}
 */
export function getPrompterList(key) {
  return PROMPTER_LISTS[key] || [];
}

/**
 * @param {string[]} items
 * @returns {string}
 */
function pickRandom(items) {
  if (!items.length) return "";
  return items[Math.floor(Math.random() * items.length)];
}

/**
 * Replace every [list.key] token with a random pick from that list.
 * Unknown keys are left unchanged.
 * @param {string} text
 * @param {{ seedPick?: (items: string[], key: string) => string }} [opts]
 * @returns {{ text: string, replaced: number, keys: string[] }}
 */
export function expandPrompterPrompt(text, opts = {}) {
  const input = String(text || "");
  const keys = [];
  let replaced = 0;
  const out = input.replace(/\[([a-z0-9]+(?:\.[a-z0-9]+)*)\]/gi, (match, key) => {
    const list = PROMPTER_LISTS[key];
    if (!list?.length) return match;
    keys.push(key);
    replaced += 1;
    if (typeof opts.seedPick === "function") return opts.seedPick(list, key);
    return pickRandom(list);
  });
  return { text: out, replaced, keys };
}

/**
 * Whether the prompt still contains expandable [list] tokens.
 * @param {string} text
 */
export function hasPrompterTokens(text) {
  return /\[[a-z0-9]+(?:\.[a-z0-9]+)*\]/i.test(String(text || ""));
}

/**
 * Keys whose id starts with the typed fragment (for autocomplete).
 * @param {string} fragment e.g. "ani" or "animal."
 */
export function suggestPrompterKeys(fragment) {
  const f = String(fragment || "").toLowerCase();
  const keys = listPrompterKeys();
  if (!f) return keys.slice(0, 12);
  return keys.filter((k) => k.startsWith(f) || k.includes(f)).slice(0, 12);
}
