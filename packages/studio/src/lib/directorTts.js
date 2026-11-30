/**
 * Director-style TTS helpers for Gemini TTS models (fofr gemini-tts-guide).
 */

export const TTS_PERFORMANCE_TAGS = [
  "excitedly",
  "bored",
  "reluctantly",
  "whispers",
  "shouting",
  "laughs",
  "sighs",
  "gasp",
  "sarcastically",
  "very fast",
  "very slow",
  "asmr",
  "amazed",
  "crying",
  "curious",
  "giggles",
  "mischievously",
  "panicked",
  "serious",
  "tired",
  "trembling",
  "singing",
];

export const TTS_VOICE_OPTIONS = [
  "Fenrir",
  "Puck",
  "Algenib",
  "Aoede",
  "Charon",
  "Kore",
  "Leda",
  "Orus",
  "Zephyr",
];

/**
 * @param {object | null | undefined} model
 */
export function isDirectorTtsModel(model) {
  if (!model?.inputs) return false;
  return !!(model.inputs.speakers && model.inputs.dialogue_turns);
}

/**
 * @param {{
 *   speakerId?: string,
 *   voiceName?: string,
 *   audioProfile?: string,
 *   style?: string,
 *   accent?: string,
 *   pace?: string,
 * }} opts
 */
export function buildSpeaker(opts = {}) {
  return {
    speaker_id: opts.speakerId || "Speaker 1",
    voice_name: opts.voiceName || "Fenrir",
    audio_profile: String(opts.audioProfile || "").trim() || "A clear narrator",
    style: String(opts.style || "").trim() || "Natural",
    accent: String(opts.accent || "").trim() || "Neutral",
    pace: String(opts.pace || "").trim() || "Natural",
  };
}

/**
 * Split transcript into dialogue turns (one speaker by default).
 * Lines starting with "Speaker N:" switch speaker_id.
 * @param {string} transcript
 * @param {string} defaultSpeakerId
 */
export function parseDialogueTurns(transcript, defaultSpeakerId = "Speaker 1") {
  const text = String(transcript || "").trim();
  if (!text) return [];
  const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  /** @type {{ text: string, speaker_id: string }[]} */
  const turns = [];
  let current = defaultSpeakerId;
  for (const line of lines) {
    const m = line.match(/^(Speaker\s*\d+)\s*:\s*(.+)$/i);
    if (m) {
      current = m[1].replace(/\s+/, " ");
      // Normalize "Speaker1" → "Speaker 1"
      current = current.replace(/^(Speaker)(\d+)$/i, "$1 $2");
      turns.push({ speaker_id: current, text: m[2].trim() });
    } else {
      turns.push({ speaker_id: current, text: line });
    }
  }
  return turns;
}

/**
 * Build API params for Gemini TTS director flow.
 * @param {{
 *   audioProfile?: string,
 *   scene?: string,
 *   directorsNotes?: string,
 *   transcript?: string,
 *   voiceName?: string,
 *   style?: string,
 *   accent?: string,
 *   pace?: string,
 *   sampleContext?: string,
 * }} fields
 */
export function buildDirectorTtsParams(fields = {}) {
  const style = String(fields.style || "").trim();
  const accent = String(fields.accent || "").trim();
  const pace = String(fields.pace || "").trim();
  const notes = String(fields.directorsNotes || "").trim();

  // Fold director notes into style when style is empty
  const effectiveStyle = style || (notes ? notes.slice(0, 200) : "Natural");
  const sampleParts = [];
  if (notes) sampleParts.push(`Director's notes: ${notes}`);
  if (fields.sampleContext) sampleParts.push(String(fields.sampleContext).trim());

  const speaker = buildSpeaker({
    audioProfile: fields.audioProfile,
    voiceName: fields.voiceName,
    style: effectiveStyle,
    accent: accent || "Neutral",
    pace: pace || "Natural",
  });

  const dialogue_turns = parseDialogueTurns(fields.transcript, speaker.speaker_id);

  return {
    speakers: [speaker],
    dialogue_turns,
    scene: String(fields.scene || "").trim(),
    sample_context: sampleParts.join("\n"),
  };
}

export const DIRECTOR_TTS_CODIR_SYSTEM = `You are a scriptwriter and audio director.
I have a simple context but NO TRANSCRIPT (or a rough one).
TASK:
1. Write a creative, engaging script based on the given context.
2. Format the entire output as a structured TTS prompt. Follow the strict output format exactly.
You may include emotion and interjection tags in brackets within the script, e.g. "[amused] Oh, really?" or "[sigh] I suppose so".

STRICT OUTPUT FORMAT:
# AUDIO PROFILE: [Invent a Name]
## "[Invent a Title]"
## THE SCENE: [Invent a Scene Title]
[Vivid description of the scene]
### DIRECTOR'S NOTES
Style: [Style instructions]
Pace: [Pace instructions]
Accent: [Accent instructions]
### SAMPLE CONTEXT
[Role/Persona description]
#### TRANSCRIPT
[Script]

CRITICAL RULE: Ensure the divider "#### TRANSCRIPT" is used exactly as written before the spoken text.
Output plain text only.`;

/**
 * Parse co-director LLM output into director fields.
 * @param {string} raw
 */
export function parseDirectorTtsScript(raw) {
  const text = String(raw || "");
  const profile =
    text.match(/#\s*AUDIO PROFILE:\s*(.+)/i)?.[1]?.trim() || "";
  const sceneBlock =
    text.match(/##\s*THE SCENE:[^\n]*\n([\s\S]*?)(?=###\s*DIRECTOR|$)/i)?.[1]?.trim() ||
    "";
  const notesBlock =
    text.match(/###\s*DIRECTOR'S NOTES\s*([\s\S]*?)(?=###\s*SAMPLE|####\s*TRANSCRIPT|$)/i)?.[1]?.trim() ||
    "";
  const style = notesBlock.match(/Style:\s*(.+)/i)?.[1]?.trim() || "";
  const pace = notesBlock.match(/Pace:\s*(.+)/i)?.[1]?.trim() || "";
  const accent = notesBlock.match(/Accent:\s*(.+)/i)?.[1]?.trim() || "";
  const sample =
    text.match(/###\s*SAMPLE CONTEXT\s*([\s\S]*?)(?=####\s*TRANSCRIPT|$)/i)?.[1]?.trim() ||
    "";
  const transcript =
    text.match(/####\s*TRANSCRIPT\s*([\s\S]*)$/i)?.[1]?.trim() || "";

  return {
    audioProfile: profile || sample.slice(0, 120),
    scene: sceneBlock,
    directorsNotes: notesBlock,
    style,
    pace,
    accent,
    sampleContext: sample,
    transcript,
  };
}

/**
 * Insert a performance tag at the start of the transcript (or after cursor text).
 * @param {string} transcript
 * @param {string} tag without brackets
 */
export function insertPerformanceTag(transcript, tag) {
  const t = String(tag || "").replace(/^\[|\]$/g, "").trim();
  if (!t) return String(transcript || "");
  const base = String(transcript || "");
  if (!base.trim()) return `[${t}] `;
  // If first line already has a tag, append another at end of selection-less insert
  return `[${t}] ${base}`;
}
