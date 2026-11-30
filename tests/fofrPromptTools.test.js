/**
 * Smoke checks for fofr-inspired prompt tools.
 * Run: node tests/fofrPromptTools.test.js
 */
import {
  expandPrompterPrompt,
  hasPrompterTokens,
  listPrompterKeys,
  PROMPTER_LISTS,
} from "../packages/studio/src/lib/prompterLists.js";
import {
  parseJsonPrompt,
  stringifyJsonPrompt,
  wrapJsonAsVariationPrompt,
  jsonAsGenerationPrompt,
  buildVariationPrompt,
  DEFAULT_JSON_TEMPLATE,
} from "../packages/studio/src/lib/jsonPrompt.js";
import {
  NEGATIVE_PRESETS,
  appendNegatives,
  getModelHint,
} from "../packages/studio/src/lib/modelHints.js";
import {
  isDirectorTtsModel,
  buildDirectorTtsParams,
  parseDialogueTurns,
  parseDirectorTtsScript,
  insertPerformanceTag,
} from "../packages/studio/src/lib/directorTts.js";

let failed = 0;
function assert(cond, msg) {
  if (!cond) {
    console.error("FAIL:", msg);
    failed += 1;
  } else {
    console.log("ok:", msg);
  }
}

// ── Prompter ──────────────────────────────────────────────────────────────
assert(listPrompterKeys().includes("animal.all"), "animal.all list exists");
assert(PROMPTER_LISTS["style.all"].length > 3, "style list populated");
assert(hasPrompterTokens("a [animal.all] in fog"), "detects tokens");
assert(!hasPrompterTokens("plain prompt"), "no false tokens");

const expanded = expandPrompterPrompt("a [animal.all] under [lighting.all]", {
  seedPick: (items) => items[0],
});
assert(expanded.replaced === 2, "replaced 2 tokens");
assert(expanded.text.includes(PROMPTER_LISTS["animal.all"][0]), "picked animal");
assert(!hasPrompterTokens(expanded.text), "no tokens left after expand");

const unknown = expandPrompterPrompt("keep [unknown.list]");
assert(unknown.replaced === 0, "unknown token left intact");
assert(unknown.text.includes("[unknown.list]"), "unknown preserved");

// ── JSON prompt ───────────────────────────────────────────────────────────
const obj = parseJsonPrompt(stringifyJsonPrompt(DEFAULT_JSON_TEMPLATE));
assert(obj.constraints && Array.isArray(obj.negative_prompt), "template shape");

const fenced = parseJsonPrompt("```json\n{\"a\":1}\n```");
assert(fenced.a === 1, "parses fenced JSON");

const vary = wrapJsonAsVariationPrompt({ vibe: "cozy" }, "make it night");
assert(vary.includes("SIGNIFICANTLY different"), "variation instruction");
assert(vary.includes("make it night"), "steer included");
assert(vary.includes('"vibe"'), "json body included");

assert(
  jsonAsGenerationPrompt({ x: 1 }, "Portrait").startsWith("Portrait"),
  "hybrid prefix",
);
assert(buildVariationPrompt("{}").includes("artistic series"), "variation prompt");

// ── Model hints / negatives ───────────────────────────────────────────────
assert(NEGATIVE_PRESETS.length >= 4, "negative presets");
assert(getModelHint("nano-banana-2")?.prefer === "speed/cost", "NB2 hint");
assert(getModelHint("nano-banana-pro")?.vs === "nano-banana-2", "Pro hint");
assert(!getModelHint("totally-unknown-model"), "no hint for unknown");

const withNeg = appendNegatives("a cat", ["text", "watermark"]);
assert(withNeg.includes("Avoid:"), "avoid block");
assert(withNeg.includes("text"), "negative kept");
assert(
  appendNegatives(withNeg, ["text"]) === withNeg,
  "idempotent negatives",
);

// ── Director TTS ──────────────────────────────────────────────────────────
assert(
  isDirectorTtsModel({
    inputs: { speakers: {}, dialogue_turns: {} },
  }),
  "detects director TTS model",
);
assert(!isDirectorTtsModel({ inputs: { prompt: {} } }), "rejects plain audio");

const turns = parseDialogueTurns(
  "Speaker 1: Hello\nSpeaker 2: [whispers] Hi",
);
assert(turns.length === 2, "two dialogue turns");
assert(turns[1].speaker_id === "Speaker 2", "speaker switch");
assert(turns[1].text.includes("[whispers]"), "tag kept");

const params = buildDirectorTtsParams({
  audioProfile: "DJ Jaz",
  scene: "London studio",
  style: "Hype",
  accent: "Brixton",
  pace: "Fast",
  voiceName: "Fenrir",
  transcript: "[excitedly] Hello London!",
  directorsNotes: "Keep energy high",
});
assert(params.speakers[0].voice_name === "Fenrir", "voice set");
assert(params.dialogue_turns[0].text.includes("[excitedly]"), "tagged turn");
assert(params.scene.includes("London"), "scene set");
assert(params.sample_context.includes("Director"), "notes in sample_context");

assert(
  insertPerformanceTag("Hello", "whispers").startsWith("[whispers]"),
  "insert tag",
);

const parsedScript = parseDirectorTtsScript(`# AUDIO PROFILE: Nova
## "Night Host"
## THE SCENE: Rooftop
Rainy city lights
### DIRECTOR'S NOTES
Style: Calm
Pace: Slow
Accent: Soft American
### SAMPLE CONTEXT
Late-night host
#### TRANSCRIPT
[softly] Welcome back.`);
assert(parsedScript.audioProfile.includes("Nova"), "parse profile");
assert(parsedScript.transcript.includes("Welcome"), "parse transcript");
assert(parsedScript.style.includes("Calm"), "parse style");

if (failed) {
  console.error(`\n${failed} failed`);
  process.exit(1);
}
console.log("\nall passed");
