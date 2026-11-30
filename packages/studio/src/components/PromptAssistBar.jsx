"use client";

import { useMemo, useState } from "react";
import {
  expandPrompterPrompt,
  hasPrompterTokens,
  listPrompterKeys,
} from "../lib/prompterLists.js";
import {
  NEGATIVE_PRESETS,
  appendNegatives,
  getModelHint,
} from "../lib/modelHints.js";

/**
 * Compact prompt tools: Prompter expand, negatives, model tip, JSON toggle.
 */
export default function PromptAssistBar({
  prompt,
  onPromptChange,
  modelId,
  jsonOpen,
  onToggleJson,
  showJson = true,
}) {
  const [negOpen, setNegOpen] = useState(false);
  const [listsOpen, setListsOpen] = useState(false);
  const [activeNegatives, setActiveNegatives] = useState(() => new Set());
  const hint = useMemo(() => getModelHint(modelId), [modelId]);
  const hasTokens = hasPrompterTokens(prompt);

  const toggleNeg = (presetId) => {
    setActiveNegatives((prev) => {
      const next = new Set(prev);
      if (next.has(presetId)) next.delete(presetId);
      else next.add(presetId);
      return next;
    });
  };

  const applyNegatives = () => {
    const items = [];
    for (const id of activeNegatives) {
      const preset = NEGATIVE_PRESETS.find((p) => p.id === id);
      if (preset) items.push(...preset.items);
    }
    onPromptChange?.(appendNegatives(prompt, items));
    setNegOpen(false);
  };

  const expandLists = () => {
    const { text, replaced } = expandPrompterPrompt(prompt);
    if (replaced === 0) {
      setListsOpen(true);
      return;
    }
    onPromptChange?.(text);
  };

  const insertToken = (key) => {
    const token = `[${key}]`;
    const base = String(prompt || "");
    const next = base && !/\s$/.test(base) ? `${base} ${token}` : `${base}${token}`;
    onPromptChange?.(next);
  };

  return (
    <div className="w-full space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {showJson && onToggleJson && (
          <Chip
            active={jsonOpen}
            onClick={onToggleJson}
            label="JSON"
            title="Structured JSON prompt tools"
          />
        )}
        <Chip
          active={hasTokens}
          onClick={expandLists}
          label={hasTokens ? "Expand [lists]" : "[lists]"}
          title="Expand [animal.all]-style tokens (prompter)"
        />
        <Chip
          active={negOpen}
          onClick={() => setNegOpen((o) => !o)}
          label="Negatives"
        />
        <Chip
          active={listsOpen}
          onClick={() => setListsOpen((o) => !o)}
          label="Insert list"
        />
        {hint && (
          <span
            className="ml-auto max-w-full sm:max-w-[55%] text-[10px] text-white/45 leading-snug truncate"
            title={hint.tip}
          >
            <span className="text-primary/80 font-semibold">{hint.title}:</span>{" "}
            {hint.tip}
          </span>
        )}
      </div>

      {negOpen && (
        <div className="rounded-md border border-white/10 bg-black/40 p-2 space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {NEGATIVE_PRESETS.map((p) => {
              const on = activeNegatives.has(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggleNeg(p.id)}
                  className={`px-2.5 py-1 rounded text-[10px] font-semibold border transition-colors ${
                    on
                      ? "border-primary/50 bg-primary/15 text-primary"
                      : "border-white/10 text-white/60 hover:border-white/25"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={applyNegatives}
            disabled={activeNegatives.size === 0}
            className="text-[10px] font-bold uppercase tracking-wider text-primary disabled:opacity-40"
          >
            Append to prompt
          </button>
        </div>
      )}

      {listsOpen && (
        <div className="rounded-md border border-white/10 bg-black/40 p-2">
          <p className="text-[10px] text-white/40 mb-1.5">
            Insert a token, then hit Expand [lists] to randomize
          </p>
          <div className="flex flex-wrap gap-1">
            {listPrompterKeys().map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => insertToken(key)}
                className="px-2 py-1 rounded text-[10px] font-mono border border-white/10 text-white/65 hover:border-primary/40 hover:text-primary transition-colors"
              >
                [{key}]
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Chip({ active, onClick, label, title }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`shrink-0 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border transition-colors ${
        active
          ? "border-primary/50 bg-primary/10 text-primary"
          : "border-white/10 bg-white/[0.03] text-white/55 hover:text-white/85 hover:border-white/25"
      }`}
    >
      {label}
    </button>
  );
}
