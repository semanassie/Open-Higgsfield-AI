---
name: long-horizon-loop
description: Run a MuAPI-only plan → verify → reflect loop for long creative or engineering goals. Use when the user wants intent alignment before a long run, a verification checklist, or skill/AGENTS reflection without Google Gemini SDK or Antigravity.
---

# Long Horizon Loop

Three MuAPI LLM passes. Ask before each call. Do not auto-chain without confirmation.

Adapted from long-horizon agent patterns (intent → verify → reflect). **No Gemini SDK, no Antigravity, no Google Interactions API.** All text calls go through Open Generative AI / MuAPI `callLLM` → `any-llm` (or catalog slug).

## Models

| Role | Default model id | When |
|------|------------------|------|
| Orchestrator | `gemini-4-carbon` | Plan, verify, reflect (deep reasoning via MuAPI catalog string only) |
| Cheap worker | `gemini-3-8-flash` or similar flash id | Parallel implementation slices if the user splits work |

Model ids are MuAPI catalog strings passed to `buildLlmCall` / `muapi.callLLM({ modelId })`. They are not a Google client dependency.

## Open Generative AI

Desktop **Agents** studio (`#agents`) runs the same three steps with Confirm before each LLM call. Prompt templates live in `prompts.md`.

| Pass | Studio / MuAPI |
|------|----------------|
| Plan | `muapi.callLLM(buildPlanPrompt(...), { modelId, useCase: 'long_horizon_plan' })` |
| Verify | `muapi.callLLM(buildVerifyPrompt(...), { modelId, useCase: 'long_horizon_verify' })` |
| Reflect | `muapi.callLLM(buildReflectPrompt(...), { modelId, useCase: 'long_horizon_reflect' })` |

## Workflow

1. **Align intent (Plan)** — Share the goal. Ask clarifying questions about edge cases and success criteria. Produce a measurable plan with milestones. Confirm before calling the LLM.
2. **Verify** — Given goal + plan (+ optional evidence: test output, logs, checklist notes), produce a pass/fail verification report and concrete next checks. Prefer measurable signals over vibes.
3. **Reflect** — Summarize what stalled, what worked, and propose updates to `AGENTS.md` or a reusable skill so the next run takes a shorter path. Confirm before calling.

## Rules

- Confirm before every MuAPI LLM call; never silent-chain Plan → Verify → Reflect.
- Keep orchestration on a strong catalog model; delegate cheap parallel work to flash-class ids when the user asks.
- Do not invent Google-only APIs, managed agents, or Antigravity harness steps.
- If MuAPI rejects a model id, fall back to another catalog entry or ask the user to pick one.
- Hosted MuAPI Agents (web) remain separate; this skill is the desktop long-horizon loop.
