---
name: cinetic-launch
description: Plan and render a landscape Kinetic launch / update / article / walkthrough film from a short brief. Uses treatment rules, timed beat JSON, seam and focus motion in a fixed Remotion template. Prefer contact-sheet stills before the master mp4. Use when the user wants a coded launch film, motion design explainer, or Cinetic-style beat timeline without free React.
license: MIT
compatibility: Desktop Open Generative AI with Node on PATH. Remotion installs into userData on first render.
---

# Cinetic launch (Kinetic)

Deliver a playable landscape mp4 and an editable beat brief. No free React: MuAPI fills JSON; Remotion `Kinetic` composition reads beats.

## Open Generative AI bridge

Desktop **VFX** studio (`#vfx`) Kinetic card and `window.localAI.remotion`:

| Action | Electron |
|--------|----------|
| Status | `remotion.getStatus()` |
| Contact sheet | `remotion.still({ compositionId: 'Kinetic', props })` |
| Full MP4 | `remotion.render({ compositionId: 'Kinetic', props })` |
| Cancel | `remotion.cancel()` |

Explainer (vertical cards) stays on `compositionId: 'Explainer'` (default).

Brief helpers live in `src/lib/filmBrief.js`. Planner: `planKineticBrief` in `src/lib/remotionPlanClient.js`. Director stores the same brief on `director_project.brief`.

## Treatments

| treatment | Aim | Rough length (Director / Marketing later) |
|-----------|-----|-------------------------------------------|
| `launch` | Name, purpose, one connected proof | 22–32 s |
| `update` | Visible difference, same item twice | 20–28 s |
| `article` | One question, evidence moves | 25–38 s |
| `walkthrough` | Product leads, real sequence | 16–22 s |

First Kinetic renders stay about **8–20 s** so local Remotion stays in the Explainer cost class.

## Beat JSON

```js
{
  version: 1,
  treatment: "launch",
  format: { width: 1920, height: 1080, fps: 30 },
  promise: "one mute-readable sentence",
  beats: [
    { id: "b1", at: 0, read: "Name", change: "visible opening change", hold: 1.6, effect: "focus" }
  ],
  credits: [{ asset: "", source: "", license: "", url: "", credit: "" }]
}
```

Rules:

1. First two seconds show a change (`focus` or `seam`).
2. One readable sans line per beat (`read` ≤ 40 chars).
3. Plan a quiet hold and a busy seam together.
4. Film must work on mute. Fill `credits` for third-party audio/stills when known.

Effects in the template: **`focus`** (soft settle on the line), **`seam`** (word opens into the change), **`hold`**.

## Workflow

1. **Brief.** Ask for product, audience, treatment, length. Call `planKineticBrief(prompt, { treatment })`.
2. **Stills.** `remotion.still({ compositionId: 'Kinetic', props })` → contact sheet. Fix beats before the master.
3. **Render.** `remotion.render({ compositionId: 'Kinetic', props })` → `kinetic-*.mp4` under userData `local-ai/remotion/out/`.
4. **Director.** Auto / pass 1 also writes `brief` beside shots for continuity of promise and credits.

Do not vend Cinetic’s Python compositor, sound catalog, or free Remotion kit into the app.
