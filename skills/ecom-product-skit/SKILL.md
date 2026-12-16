---
name: ecom-product-skit
description: Build a reusable Blender project for short low-poly comedy skits where a product is part of the joke. Uses episode.json + build.py, four timed shots, captions/HUD, and a vertical MP4. Use for ecom affiliate skits, product reveals, and early-2000s console cutscene look via the VFX Blender bridge.
---

# Ecom product skit (Blender)

Editable `.blend` + finished vertical MP4. Product artwork path, brand text, dialogue, subtitle cues, HUD values, and shot timings live in `episode.json`. Build with `build.py` (bpy). Ask before the full render.

## Open Generative AI

Desktop **VFX** → episode type **ecom** → New episode (copies this template) → Confirm preview → Confirm full.

| Action | Bridge |
|--------|--------|
| New ecom episode | `blender.newEpisode({ type: 'ecom', projectId })` |
| Build from episode.json | `blender.ecomBuild()` → `blender -b -P build.py` |
| Preview / full assemble | Confirm, then existing render helpers + ffmpeg |

## Inputs

- Reference look (optional video outside the repo)
- Product photo + logo/print artwork
- Brand name, website, exact wording
- Optional skit idea, character models, voices, music

If no skit: pitch three short ideas; build the one where the product fits most naturally. Leave website off the end card if missing. Mark placeholder assets clearly.

## Joke

Everyday situation; one habit, one prop, one oddly specific reason. Friend asks the obvious question; lead answers deadpan. Product connects habit + prop + reason. One setup, one punchline. No “link in bio” in the scene.

## Four shots (default 720×1280, 30 fps, 524 frames)

Adjust cues to real voice recordings.

| Frames | Beat |
|--------|------|
| 1–135 | Introduce — lead already doing something; product readable; friend enters; one POV caption |
| 136–270 | Habit — wide enough for hands/feet/prop; whole deliberate action |
| 271–419 | Line — doorway/exit; friend question; deadpan answer; walk out; hold on friend; red game-style status |
| 420–524 | Reveal — warm daylight; product clear; slow camera; brand then URL/CTA off the artwork |

## Look / animation / overlays

Early-2000s console cutscene: angular humans, chunky hair, loose clothes, simple scenery, slightly stiff motion. Real artwork on garment UVs/decals. Keyframe eyes, glances, grips, weight shifts. Pixel HUD + outlined subtitles (friend pale blue, lead warm yellow). Editable overlays via sequencer or overlay scene.

## Deliver

`episode.json`, `build.py`, `.blend`, final MP4, one command for the next episode. Low-res preview first; inspect one frame per shot plus the hand-takes-prop frame before final.
