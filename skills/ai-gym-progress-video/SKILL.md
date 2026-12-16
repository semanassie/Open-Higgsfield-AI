---
name: ai-gym-progress-video
description: Create a stair-climber gym selfie, a six-view character sheet, and a continuous post-workout posing video. Uses Seedream 5.5, GPT Image 2.6, and Wan 3.0 Prime reference-to-video. Use when the user wants an AI gym progress video, fitness selfie turnaround, or post-workout UGC clip.
---

# AI Gym Progress Video

Three MuAPI steps. Ask before each generate. Do not auto-chain without confirmation.

## Models

| Step | Model id | Role |
|------|----------|------|
| 1 Portrait | `seedream-5.5` | High-angle stair-climber selfie, 9:16 |
| 2 Character sheet | `gpt-image-2.6-flare-image-to-image` | Six-view turnaround from the selfie |
| 3 Video | `wan3.0-prime-reference-to-video` | Sheet = Image 1, performance clip = Video 1 |

Settings for step 3: `aspect_ratio: 9:16`, `duration: 11` (trim toward 10.87 s in edit if needed), resolution `720p` unless the user asks otherwise.

## Open Generative AI

Desktop **Gym** studio (`#gym`) runs the same steps with Confirm before each call. Prompts live in `prompts.md`.

| Action | Studio / MuAPI |
|--------|----------------|
| Selfie | `muapi.generateImage({ model: 'seedream-5.5', aspect_ratio: '9:16', prompt })` |
| Sheet | `muapi.generateI2I({ model: 'gpt-image-2.6-flare-image-to-image', images_list: [selfie], prompt })` |
| Video | `muapi.generateR2V({ model: 'wan3.0-prime-reference-to-video', images_list: [sheet], videos_list: [video1], aspect_ratio: '9:16', duration: 11, prompt })` |

## Workflow

1. **Portrait** — Run the portrait prompt from `prompts.md` in Seedream 5.5 at 9:16. Show settings and ask before generating. Let the user pick the selfie to continue.
2. **Character sheet** — Attach the selfie to GPT Image 2.6. Use the six-view prompt. Check front/side/back agree on face, hair, outfit, proportions.
3. **Post-workout video** — Wan 3.0 Prime reference-to-video. Image 1 = character sheet. Video 1 = user-uploaded performance reference (e.g. `simone_gym_girl.mp4` from an external skill ZIP). Image controls character/outfit; video controls performance, timing, camera, environment.
4. **Review** — Check identity, outfit, timing, floor contact. Export 9:16; trim to ~10.87 s if needed.

## Rules

- Ask whether to start with a new selfie or an existing character sheet.
- Check that MuAPI / the app catalogs the exact model; if missing, give the full prompt and settings for manual run.
- Do not invent a reference performance video. The user must supply Video 1.
- Keep prompts in `prompts.md` as the source of truth for copy/paste.
