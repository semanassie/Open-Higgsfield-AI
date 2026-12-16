---
name: shot-ref
description: Build a timed Seedance 2.5 Omni Reference prompt from ordered stills and one reference video. Normalizes @Image / @Video tags. Confirm before generate. No face-filter bypass.
---

# Shot Ref

One MuAPI call: `seedance-2.5-omni-reference` with `prompt` + `images_list` + `videos_list`.

## Open Generative AI

Desktop **Shot** studio (`#shotref`) uploads ordered stills and one reference clip, drafts the shot list via `muapi.callLLM`, then Confirm → `muapi.generateShotRef`.

| Field | Value |
|-------|-------|
| Model | `seedance-2.5-omni-reference` |
| Images | Up to 12 stills (`@Image1`…) |
| Video | One clip (`@Video1`) |
| Task type | `reference` |
| Defaults | 720p · 16:9 · 5s (4–30) |

## Workflow

1. Prepare scene / character stills and a timing reference video.
2. Label stills in upload order; paste timing notes or a shot list.
3. Ask the agent to draft / normalize tags (`@图片N` → `@ImageN`). Confirm.
4. Send prompt + media to Seedance 2.5 Omni Reference. Confirm.

## Rules

- Confirm every MuAPI call.
- Reference only uploaded `@ImageN` / `@Video1` tags.
- Preserve hard cuts, black frames, and the user's prohibition list when present.
- Do not invent face-filter bypass (sunglasses, masks, etc.).
- Do not ship a canned Avengers / franchise prompt — user assets only.
