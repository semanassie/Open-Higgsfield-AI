"use client";

import { useState, useCallback } from "react";
import { callLlm } from "../muapi.js";
import {
  DEFAULT_JSON_TEMPLATE,
  JSON_PROMPT_SYSTEM,
  JSON_TO_PROSE_SYSTEM,
  parseJsonPrompt,
  stringifyJsonPrompt,
  buildTextToJsonUserPrompt,
  wrapJsonAsVariationPrompt,
  jsonAsGenerationPrompt,
} from "../lib/jsonPrompt.js";

const DEFAULT_LLM = "gemini-3-1-pro";

/**
 * Structured JSON prompt tools for Image Studio (fofr-style).
 */
export default function JsonPromptPanel({
  apiKey,
  prompt,
  imageUrl = "",
  onApplyPrompt,
  onClose,
  llmModelId = DEFAULT_LLM,
}) {
  const [jsonText, setJsonText] = useState(() =>
    stringifyJsonPrompt(DEFAULT_JSON_TEMPLATE),
  );
  const [steer, setSteer] = useState("");
  const [busy, setBusy] = useState(null); // 'from-prompt' | 'from-image' | 'prose' | null
  const [error, setError] = useState(null);

  const runLlm = useCallback(
    async (systemPrompt, userPrompt) => {
      if (!apiKey) throw new Error("API key required");
      return callLlm(apiKey, {
        modelId: llmModelId,
        systemPrompt,
        prompt: userPrompt,
      });
    },
    [apiKey, llmModelId],
  );

  const handleFromPrompt = async () => {
    setBusy("from-prompt");
    setError(null);
    try {
      const raw = await runLlm(
        JSON_PROMPT_SYSTEM,
        buildTextToJsonUserPrompt(prompt || "a cinematic portrait"),
      );
      const obj = parseJsonPrompt(raw);
      setJsonText(stringifyJsonPrompt(obj));
    } catch (e) {
      setError(e.message?.slice(0, 160) || "Failed to build JSON");
    } finally {
      setBusy(null);
    }
  };

  const handleFromImage = async () => {
    if (!imageUrl) {
      setError("Upload a reference image first");
      return;
    }
    setBusy("from-image");
    setError(null);
    try {
      const raw = await runLlm(
        JSON_PROMPT_SYSTEM,
        buildTextToJsonUserPrompt(
          prompt ||
            "Reverse-engineer a detailed JSON prompt that would recreate this image. Capture subject, style, lighting, camera, background, constraints.",
          imageUrl,
        ),
      );
      const obj = parseJsonPrompt(raw);
      setJsonText(stringifyJsonPrompt(obj));
    } catch (e) {
      setError(e.message?.slice(0, 160) || "Failed to build JSON from image");
    } finally {
      setBusy(null);
    }
  };

  const handleToProse = async () => {
    setBusy("prose");
    setError(null);
    try {
      parseJsonPrompt(jsonText); // validate
      const prose = await runLlm(JSON_TO_PROSE_SYSTEM, jsonText);
      onApplyPrompt?.(String(prose || "").trim());
    } catch (e) {
      setError(e.message?.slice(0, 160) || "Failed to convert to prose");
    } finally {
      setBusy(null);
    }
  };

  const handleApplyJson = () => {
    setError(null);
    try {
      const obj = parseJsonPrompt(jsonText);
      onApplyPrompt?.(jsonAsGenerationPrompt(obj));
    } catch (e) {
      setError(e.message?.slice(0, 120) || "Invalid JSON");
    }
  };

  const handleApplyVariation = () => {
    setError(null);
    try {
      const obj = parseJsonPrompt(jsonText);
      onApplyPrompt?.(wrapJsonAsVariationPrompt(obj, steer));
    } catch (e) {
      setError(e.message?.slice(0, 120) || "Invalid JSON");
    }
  };

  const handleLoadTemplate = () => {
    setJsonText(stringifyJsonPrompt(DEFAULT_JSON_TEMPLATE));
    setError(null);
  };

  return (
    <div className="w-full rounded-md border border-white/10 bg-[#0a0a0a]/95 backdrop-blur-xl p-3 shadow-2xl space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary/80">
            JSON Prompt
          </p>
          <p className="text-[11px] text-white/40 mt-0.5">
            Structure → control style → vary while keeping the vibe
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-[10px] font-semibold uppercase tracking-wider text-white/40 hover:text-white/80"
          >
            Close
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        <ToolBtn
          onClick={handleFromPrompt}
          disabled={!!busy}
          label={busy === "from-prompt" ? "Building…" : "From prompt"}
        />
        <ToolBtn
          onClick={handleFromImage}
          disabled={!!busy || !imageUrl}
          label={busy === "from-image" ? "Building…" : "From image"}
          title={!imageUrl ? "Upload a reference image first" : undefined}
        />
        <ToolBtn onClick={handleLoadTemplate} disabled={!!busy} label="Template" />
        <ToolBtn
          onClick={handleToProse}
          disabled={!!busy}
          label={busy === "prose" ? "Converting…" : "→ Prose"}
        />
      </div>

      <textarea
        value={jsonText}
        onChange={(e) => setJsonText(e.target.value)}
        rows={10}
        spellCheck={false}
        className="w-full bg-black/40 border border-white/10 rounded-md p-3 text-[11px] font-mono text-white/85 placeholder:text-white/20 focus:outline-none focus:border-primary/40 resize-y min-h-[140px] max-h-[280px] custom-scrollbar leading-relaxed"
        placeholder="{ … }"
      />

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={steer}
          onChange={(e) => setSteer(e.target.value)}
          placeholder="Variation steer (e.g. make it night time)"
          className="flex-1 bg-white/[0.03] border border-white/10 rounded-md px-3 py-2 text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-primary/40"
        />
        <div className="flex gap-1.5 shrink-0">
          <ToolBtn onClick={handleApplyJson} label="Use JSON" primary />
          <ToolBtn onClick={handleApplyVariation} label="Vary vibe" />
        </div>
      </div>

      {error && (
        <p className="text-[11px] text-red-400/90 leading-snug">{error}</p>
      )}
    </div>
  );
}

function ToolBtn({ onClick, label, disabled, primary, title }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={
        primary
          ? "px-3 py-2 rounded-md text-[11px] font-bold bg-primary text-black hover:bg-white disabled:opacity-40 transition-colors"
          : "px-3 py-2 rounded-md text-[11px] font-semibold border border-white/10 bg-white/[0.03] text-white/70 hover:text-white hover:border-white/25 disabled:opacity-40 transition-colors"
      }
    >
      {label}
    </button>
  );
}
