---
name: vr360-pack
description: Generate a 360° VR environment pack from one scene brief — day equirect, evening relight, metric depth, surface normals, emissive glow, and occlusion fill. Uses MuAPI Nano Banana 3 when available. Use for VR skyboxes, WebXR/Three.js panoramas, Blender/Unity/Unreal/Godot environment maps.
---

# VR 360 Pack

Six MuAPI image steps. Ask before each generate. Do not auto-chain without confirmation. No Gemini SDK / Antigravity.

## Models

| Role | Prefer | Fallback |
|------|--------|----------|
| Day (T2I) | `nano-banana-3` | `nano-banana-2-1` |
| Relights / maps (I2I) | `nano-banana-3-edit` | `nano-banana-2-1-edit` |

Aspect: `2:1` if the schema lists it, otherwise `21:9` (Nano Banana 3 uses the `size` field). Resolution: highest available in schema (often `4K` / `8K` on NB3) without inventing unsupported tiers. Prefer `png` when the model allows it (maps).

## Open Generative AI

Desktop **VR** studio (`#vr360`) runs the same six Confirm steps. Prompts live in `prompts.md`.

| Step | Call |
|------|------|
| 1 Day 360 | `muapi.generateImage({ model, prompt, aspect_ratio/size, resolution })` |
| 2–6 | `muapi.generateI2I({ model, prompt, images_list: [dayUrl], aspect_ratio/size, resolution })` |

## Workflow

1. **Day 360** — Equirectangular interior/exterior, locked camera. Confirm.
2. **Evening aurora** — Same geometry, night + aurora/warm practicals. Confirm.
3. **Metric depth** — Grayscale near→far map, 1:1 aligned. Confirm.
4. **Surface normals** — Camera-space XYZ→RGB normals. Confirm.
5. **Emissive glow** — Only light emitters on black. Confirm.
6. **Occlusion fill** — Erase foreground architecture; continue outdoor landscape. Confirm.

Deliver the six URLs for VR headsets, WebXR / Three.js, Blender, Unity, Unreal, Godot.

## Rules

- Confirm every MuAPI call.
- Keep the same day plate as the sole I2I reference for steps 2–6.
- Do not invent stereo 3D or 8K if the catalog schema does not list it.
