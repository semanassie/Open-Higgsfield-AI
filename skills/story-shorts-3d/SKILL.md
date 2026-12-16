---
name: story-shorts-3d
description: Make original vertical 3D story shorts in Blender (EEVEE) with narration, captions, and an editable .blend. Use for grounded game-cinematic storytelling shorts, revenge-style arcs, signature props, and 1080x1920 MP4 delivery via the desktop VFX Blender bridge.
---

# Story shorts (3D · Blender)

Reuse this workflow with a different story each time. Prefer available rigged humans. Ask before a full render. No MuAPI video gen — local Blender + ffmpeg only.

## Open Generative AI

Desktop **VFX** studio Blender section: set episode type to **story**, create episode, Confirm preview (≈10 s hardest acting beat), then Confirm full 1080×1920 @ 30 fps.

| Action | Bridge |
|--------|--------|
| New story episode | `blender.newEpisode({ type: 'story', projectId })` |
| Build / preview / render | existing `blender.build` / `blender.render` with Confirm |

## Intake (ask all three, then wait)

1. What story? If only a topic, pitch five one-sentence ideas with different endings.
2. How long? Default 90–100 s, or a 10-second test scene.
3. Narration: upload, record a script you write, or local TTS? Ask about character rigs and SFX.

## Pipeline

1. **Reference** — If a reference clip exists in the project folder, ffprobe specs + FFmpeg contact sheet; inspect cuts, acting, face size, caption placement. Create a fresh story, cast, locations, and signature prop (do not copy the reference coffin).
2. **Story** — Write for the ear. Visible want in the first seconds. Decision with a cost. One physical object that changes meaning by the ending. Alternate narration and actable lines. Three titles + script; wait for approval before building scenes.
3. **Blender look** — Grounded, slightly rough 3D game cinematic. Distinctive faces, textured skin, separated hair clumps, worn materials. Same lead across the short; age face/posture/clothes if years pass. bpy for sets, props, cameras, animation. Check Blender version, engine, hardware, local assets first. Prefer EEVEE. Sun + sky exteriors; motivated interiors. Build only what the camera sees.
4. **Camera / acting** — Per shot: spoken line, framing, visible action, cut reason. Preserve eyelines. Animate thoughts in sequence; offset eyes/head/shoulders/hands. Plant feet; lock hands to props.
5. **Audio / captions** — Align words before final timing. Captions: small bold white sans, centered, ~¾ down, dark shadow. Keep clear of faces/hands.
6. **Preview → deliver** — Storyboard contact sheet + 10 s preview of hardest beat (face + hand on prop + captions). Wait for yes. Full: 1080×1920, 30 fps, resumable frame sequences, H.264 + AAC. Deliver MP4, editable .blend, script/captions, one rebuild command. Report the weakest shot plainly.

## Rules

- Confirm before full render.
- Tell the user if suitable rigs are missing before the full render; show achievable quality in the test scene.
- Keep paths relative under the VFX Blender project folder.
