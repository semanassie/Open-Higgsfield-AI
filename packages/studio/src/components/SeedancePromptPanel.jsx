"use client";

import { useMemo, useState } from "react";
import {
  listCategories,
  searchPrompts,
} from "../lib/seedancePrompts.js";

/**
 * Compact Seedance 2.5 prompt catalog for VideoStudio.
 * Apply fills the prompt; parent owns generation.
 */
export default function SeedancePromptPanel({
  activePresetId = null,
  onApply,
  onClear,
  compact = true,
}) {
  const categories = useMemo(() => ["All", ...listCategories()], []);
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const results = useMemo(
    () => searchPrompts({
      category: category === "All" ? "" : category,
      query,
    }),
    [category, query],
  );

  const visible = results.slice(0, compact && !open ? 6 : 40);

  return (
    <div className="w-full border-b border-white/[0.06] pb-2 mb-1">
      <div className="flex items-center justify-between gap-2 px-1 mb-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#22d3ee]/80">
            Seedance prompts
          </p>
          <p className="text-[10px] text-white/35 mt-0.5">
            {results.length} templates — Use fills the prompt bar
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activePresetId && typeof onClear === "function" && (
            <button
              type="button"
              onClick={onClear}
              className="text-[10px] font-semibold uppercase tracking-wider text-white/40 hover:text-white/80 transition-colors"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="text-[10px] font-semibold uppercase tracking-wider text-white/50 hover:text-[#22d3ee] transition-colors"
          >
            {open ? "Less" : "Browse"}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar pb-1 px-1">
        {categories.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-colors ${
                active
                  ? "bg-[#22d3ee]/15 border-[#22d3ee]/40 text-[#22d3ee]"
                  : "bg-white/[0.03] border-white/[0.06] text-white/45 hover:text-white/80"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      <div className="px-1 mt-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search title, tags, summary…"
          className="w-full rounded-lg bg-white/[0.04] border border-white/[0.06] px-3 py-1.5 text-xs text-white placeholder:text-white/25 outline-none focus:border-[#22d3ee]/40"
        />
      </div>

      {(open || query || category !== "All") && (
        <ul className="mt-2 max-h-48 overflow-y-auto custom-scrollbar px-1 space-y-1">
          {visible.map((entry) => {
            const active = activePresetId === entry.id;
            return (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => onApply?.(entry)}
                  className={`w-full text-left rounded-lg border px-2.5 py-2 transition-colors ${
                    active
                      ? "border-[#22d3ee]/50 bg-[#22d3ee]/10"
                      : "border-white/[0.05] bg-white/[0.02] hover:bg-white/[0.05]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-white/85 leading-snug">
                      {entry.title}
                    </span>
                    <span className="shrink-0 text-[9px] uppercase tracking-wide text-white/35">
                      {entry.durationLabel || "—"}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[10px] text-white/40">
                    <span>{entry.difficulty || "—"}</span>
                    <span className="text-white/20">·</span>
                    <span className="truncate">{entry.category}</span>
                  </div>
                </button>
              </li>
            );
          })}
          {!visible.length && (
            <li className="text-[11px] text-white/35 px-1 py-2">No prompts match.</li>
          )}
          {results.length > visible.length && (
            <li className="text-[10px] text-white/30 px-1 py-1">
              Showing {visible.length} of {results.length} — refine search or open Browse
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
