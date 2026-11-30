"use client";

import { useEffect, useState } from "react";
import { callLlm } from "../muapi.js";
import {
  TTS_PERFORMANCE_TAGS,
  TTS_VOICE_OPTIONS,
  buildDirectorTtsParams,
  DIRECTOR_TTS_CODIR_SYSTEM,
  parseDirectorTtsScript,
  insertPerformanceTag,
} from "../lib/directorTts.js";

const DEFAULT_LLM = "gemini-3-7-flash";

/**
 * Director-style form for Gemini TTS models (audio profile / scene / notes / tags).
 */
export default function DirectorTtsPanel({
  apiKey,
  value,
  onChange,
  llmModelId = DEFAULT_LLM,
}) {
  const [audioProfile, setAudioProfile] = useState(
    value?.audioProfile || "A charismatic radio DJ",
  );
  const [scene, setScene] = useState(
    value?.scene || "A bright late-night studio overlooking a city skyline",
  );
  const [directorsNotes, setDirectorsNotes] = useState(
    value?.directorsNotes || "",
  );
  const [style, setStyle] = useState(value?.style || "Vocal smile, upbeat");
  const [accent, setAccent] = useState(value?.accent || "Neutral");
  const [pace, setPace] = useState(value?.pace || "Energetic");
  const [voiceName, setVoiceName] = useState(value?.voiceName || "Fenrir");
  const [transcript, setTranscript] = useState(
    value?.transcript ||
      '[excitedly] Hey there — I\'m ready when you are. [whispers] Let\'s make something great.',
  );
  const [contextBrief, setContextBrief] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // Push structured params upward whenever fields change
  useEffect(() => {
    const params = buildDirectorTtsParams({
      audioProfile,
      scene,
      directorsNotes,
      style,
      accent,
      pace,
      voiceName,
      transcript,
    });
    onChange?.(params, {
      audioProfile,
      scene,
      directorsNotes,
      style,
      accent,
      pace,
      voiceName,
      transcript,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync on field edits only
  }, [
    audioProfile,
    scene,
    directorsNotes,
    style,
    accent,
    pace,
    voiceName,
    transcript,
  ]);

  const handleCoDirector = async () => {
    if (!apiKey) {
      setError("API key required");
      return;
    }
    const brief =
      contextBrief.trim() ||
      `${audioProfile}. Scene: ${scene}. Style: ${style}.`;
    setBusy(true);
    setError(null);
    try {
      const raw = await callLlm(apiKey, {
        modelId: llmModelId,
        systemPrompt: DIRECTOR_TTS_CODIR_SYSTEM,
        prompt: `INPUT CONTEXT:\n${brief}`,
      });
      const parsed = parseDirectorTtsScript(raw);
      if (parsed.audioProfile) setAudioProfile(parsed.audioProfile);
      if (parsed.scene) setScene(parsed.scene);
      if (parsed.directorsNotes) setDirectorsNotes(parsed.directorsNotes);
      if (parsed.style) setStyle(parsed.style);
      if (parsed.pace) setPace(parsed.pace);
      if (parsed.accent) setAccent(parsed.accent);
      if (parsed.transcript) setTranscript(parsed.transcript);
    } catch (e) {
      setError(e.message?.slice(0, 160) || "Co-director failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 rounded-md border border-zinc-700/80 bg-zinc-900/50 p-4">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
          Director TTS
        </p>
        <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
          Audio profile → scene → director notes → tagged transcript
        </p>
      </div>

      <Field label="Audio profile" value={audioProfile} onChange={setAudioProfile} />
      <Field label="Scene" value={scene} onChange={setScene} multiline />
      <Field
        label="Director's notes"
        value={directorsNotes}
        onChange={setDirectorsNotes}
        multiline
        placeholder="Style, pacing, accent details…"
      />

      <div className="grid grid-cols-2 gap-2">
        <Field label="Style" value={style} onChange={setStyle} compact />
        <Field label="Accent" value={accent} onChange={setAccent} compact />
        <Field label="Pace" value={pace} onChange={setPace} compact />
        <div className="space-y-1">
          <label className="block text-[10px] font-bold text-zinc-300 uppercase tracking-wider">
            Voice
          </label>
          <select
            value={voiceName}
            onChange={(e) => setVoiceName(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-700 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-primary/50"
          >
            {TTS_VOICE_OPTIONS.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-[10px] font-bold text-zinc-300 uppercase tracking-wider">
          Performance tags
        </label>
        <div className="flex flex-wrap gap-1">
          {TTS_PERFORMANCE_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setTranscript((t) => insertPerformanceTag(t, tag))}
              className="px-2 py-0.5 rounded text-[10px] font-mono border border-zinc-700 text-zinc-300 hover:border-primary/40 hover:text-primary transition-colors"
            >
              [{tag}]
            </button>
          ))}
        </div>
      </div>

      <Field
        label="Transcript"
        value={transcript}
        onChange={setTranscript}
        multiline
        rows={5}
        placeholder='[excitedly] Hello…'
      />

      <div className="space-y-2 pt-1 border-t border-zinc-800">
        <Field
          label="Co-director brief"
          value={contextBrief}
          onChange={setContextBrief}
          placeholder="e.g. morning radio hype for a product launch"
          compact
        />
        <button
          type="button"
          onClick={handleCoDirector}
          disabled={busy}
          className="w-full py-2.5 rounded text-xs font-bold border border-primary/40 text-primary hover:bg-primary/10 disabled:opacity-40 transition-colors"
        >
          {busy ? "Writing script…" : "Ask co-director (LLM)"}
        </button>
      </div>

      {error && (
        <p className="text-[11px] text-red-400/90">{error}</p>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  multiline,
  rows = 3,
  placeholder,
  compact,
}) {
  const cls =
    "w-full bg-zinc-950 border border-zinc-700 rounded px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-primary/50 resize-y";
  return (
    <div className={compact ? "space-y-1" : "space-y-1.5"}>
      <label className="block text-[10px] font-bold text-zinc-300 uppercase tracking-wider">
        {label}
      </label>
      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={rows}
          placeholder={placeholder}
          className={cls}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cls}
        />
      )}
    </div>
  );
}
