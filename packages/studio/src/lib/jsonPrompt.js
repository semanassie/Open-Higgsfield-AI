/**
 * Structured JSON prompt helpers (fofr-style Nano Banana workflow).
 * Client-side templates + LLM system prompts; no network here.
 */

export const DEFAULT_JSON_TEMPLATE = {
  subject: {
    demographics: { age: "", gender: "" },
    face: {
      skin: { tone: "", texture: "", details: "" },
      eyes: { color: "", gaze_direction: "", makeup: "", eyebrows: "" },
      mouth: { shape: "", color: "", expression: "" },
    },
    hair: { style: "", color: "", texture: "", details: "" },
    pose: { head_position: "", body_position: "", energy: "" },
  },
  attire: {
    top: { item: "", color: "", texture: "", fit: "" },
  },
  photography: {
    style: "",
    shot_scale: "",
    lighting: { type: "", source: "", details: "" },
    camera_gear: { lens: "", aperture: "", focus: "" },
    post_processing: { look: "", grading: "" },
  },
  background: { type: "", color: "", texture: "", depth: "" },
  aesthetic_fidelity: {
    medium: "Digital Photography",
    vibe: "",
    visual_qualities: [],
  },
  constraints: {
    must_keep: [],
    avoid: [],
  },
  negative_prompt: [],
};

export const JSON_PROMPT_SYSTEM = `You are an expert prompt engineer for image models (Nano Banana Pro / Flux / similar).
Your task is to convert the user's description into a sophisticated, EXTREMELY DETAILED JSON prompt.
You must output a single valid JSON object — no markdown fences, no commentary.

### JSON STRUCTURE GUIDELINES:
1. Dynamic Fields: ADD new fields that capture subject-specific details (e.g. plating_style for food, architecture_era for buildings).
2. Remove Irrelevant Fields: Do NOT include fields that don't apply. If the subject is a stove, omit hair/skin/pose entirely.
3. For People: use subject, face, skin, hair, clothing/pose structure.
4. For Non-Humans: invent a structure that fits (e.g. chassis, paint_finish, wheels for a car).
5. Always include "constraints" with "must_keep" and "avoid" arrays, and "negative_prompt" as a string array.

### AESTHETIC GOALS:
- Medium specificity: brushwork, canvas texture, film grain when style requires it.
- Lighting: soft/hard/volumetric/golden hour/studio/rim — be precise.
- Camera (focal length, DoF) only when photorealism is intended.`;

export const JSON_TO_PROSE_SYSTEM = `Given this JSON image prompt, keep all the details and convert it to prose.
Use only paragraphs. Be concise. Output plain text only — no markdown, no JSON.`;

export const VARIATION_INSTRUCTION =
  "Generate a new image with SIGNIFICANTLY different nouns, objects, color palette and pose compared to the JSON below. CRITICAL: Strictly preserve the original 'vibe', 'aesthetic', and 'mood'. The result should look like a distinct image from the same artistic series.";

/**
 * @param {string} raw
 * @returns {object}
 */
export function parseJsonPrompt(raw) {
  const text = String(raw || "").trim();
  if (!text) throw new Error("Empty JSON prompt");
  let jsonText = text;
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) jsonText = fence[1].trim();
  const start = jsonText.indexOf("{");
  const end = jsonText.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Response is not JSON");
  }
  const parsed = JSON.parse(jsonText.slice(start, end + 1));
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("JSON prompt must be an object");
  }
  return parsed;
}

/**
 * @param {unknown} value
 * @returns {string}
 */
export function stringifyJsonPrompt(value) {
  return JSON.stringify(value, null, 2);
}

/**
 * @param {string} description
 * @param {string} [imageUrl]
 * @returns {string}
 */
export function buildTextToJsonUserPrompt(description, imageUrl = "") {
  const parts = [
    "Convert the following into a detailed image-generation JSON prompt.",
    "Adapt keys to the subject. Always include constraints and negative_prompt.",
    "",
  ];
  if (imageUrl) {
    parts.push(`Reference image URL (use if you can analyze it): ${imageUrl}`, "");
  }
  parts.push("Description:", String(description || "").trim() || "(minimal — invent a strong portrait template)");
  parts.push("", "Example depth/granularity reference (adapt keys):");
  parts.push(stringifyJsonPrompt(DEFAULT_JSON_TEMPLATE));
  return parts.join("\n");
}

/**
 * @param {object|string} json
 * @param {string} [steer]
 * @returns {string}
 */
export function buildVariationPrompt(json, steer = "") {
  const body = typeof json === "string" ? json : stringifyJsonPrompt(json);
  const steerLine = steer.trim()
    ? `Additional Instruction: ${steer.trim()}\n`
    : "";
  return `${steerLine}${VARIATION_INSTRUCTION}\n\n${body}`;
}

/**
 * Prefix a JSON blob so the image model generates a same-vibe variation.
 * @param {object|string} json
 * @param {string} [steer]
 */
export function wrapJsonAsVariationPrompt(json, steer = "") {
  return buildVariationPrompt(json, steer);
}

/**
 * Use structured JSON (or hybrid prose+JSON) as the generation prompt string.
 * @param {object|string} json
 * @param {string} [prosePrefix]
 */
export function jsonAsGenerationPrompt(json, prosePrefix = "") {
  const body = typeof json === "string" ? json.trim() : stringifyJsonPrompt(json);
  const prefix = String(prosePrefix || "").trim();
  return prefix ? `${prefix}\n\n${body}` : body;
}
