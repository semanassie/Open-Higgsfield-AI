---
name: coded-3d-shorts
description: Make a vertical (9:16) "build the perfect home for your pet" style Short entirely in code — no video or image model. Claude writes the script, builds a small three.js diorama, ties every moment to spoken words, and renders MP4 with a headless browser + ffmpeg. Use when the user wants a coded 3D short, a pet-home explainer Short, or a toon-ink diorama animated to voice-over.
---

# Coded 3D Shorts

You make a **105 to 110 second** vertical Short (1080×1920, 30 fps) where every frame is drawn by code. No video or image generation credits. The picture is a web page with one canvas and `window.renderOut(t)` as a **pure function of time**. A script opens the page in a hidden browser, asks for each frame, and pipes pixels to ffmpeg.

This skill describes the process. Open Generative AI does **not** ship a shared three.js renderer in this slice — you build the project files in the working folder.

## What you need (host)

- Node.js and **ffmpeg** on PATH
- Chrome or Edge (headless) via puppeteer-core or Playwright
- Python for voice (`edge-tts`) and contact sheets (Pillow)
- A local copy of **three.js** (no CDN)

## Hard rules

1. **`renderOut(t)` is pure.** Same `t` → same frame. No clocks, no unseeded random, no frame-to-frame counters.
2. **No second is typed by hand.** Voice timestamps drive named cues (`lid: W(2, 'snap')`). Change the voice and the film follows.
3. **Lead animal is a tube or stick figure.** Snake = tube on a centre line; fish = tube + fins; crab = shell + stick legs. A furry four-legged lead needs a rig — skip it.
4. **Contact sheets after every stage.** Most bugs are obvious in stills, not in code.
5. **Do not copy** a reference Short's script, art, logo, or voice. Measuring format (length, shot rhythm, caption style) is fine. Everything you ship is original.

## Format (measured recipe)

| Trait | Target |
|---|---|
| Length | 105–110 s |
| Narration | 330–400 words, ~3.5 wps, short sentences |
| Shots | One shot per sentence (~2 s), camera never still |
| Set | One small diorama that starts empty and fills up |
| Loop | Last frame equals first (empty set) |
| Sound | Voice + short coded SFX, no music |

### Beat sheet

1. **Hook (0–14 s)** — bare setup looks fine; animal shows it is not; first fix + name tag.
2. **Loops (~12 s each)** — when + visible problem → why (one fact) → "so you add X" (pop-in) → how it works → name tag.
3. **False ending (~50–60%)** — "now it has everything" → green ticks → "except…" → one more loop.
4. **Twist (~75%)** — looks like trouble but is normal; wrong reaction rewound; right response.
5. **Rule (last ~8 s)** — one-line rule, puff of smoke, empty set again.

## Look

- Flat toon colour (three tones by face direction), dark ink outline from a normal+id post-pass.
- Primitives only: boxes, cylinders, tubes, turned profiles. No imported models.
- Soft dark blob under objects; glass = faint tint + two white streaks.
- Pop-ins: scale up with overshoot behind white particle puffs, **on the spoken word**.
- Captions: 1–3 lowercase words, white + dark outline, pop per spoken word.
- Thought-bubble pictograms for "why"; floating number labels with units.

## Eight steps

Work in **one folder**. Finish each step before the next.

### 1. Study a reference (optional)

If the user gave `reference.mp4`: extract frames + word-timed transcript. Report beat structure, wps, shot length, repeating devices, hex colours, caption motion, ending. **Format only** — do not reuse script/art/logo.

### 2. Script

Write narration for the user's topic (e.g. "perfect home for a hermit crab") into `vo/script.json`: beats → sentences. Facts must be checkable. No medical claims.

### 3. Voice and cues

- `vo/make_vo.py` with edge-tts (sentence-by-sentence, cached, retries).
- Output `audio/vo.wav` and word times (`data/vo.js`).
- Adjust rate until total is 105–110 s.
- `src/cues.js`: every film moment as a named cue from a spoken word.

### 4. Renderer

- Page with 1080×1920 canvas, local three.js, `window.renderOut(t)`.
- Toon pass + ink outline (normal/id discontinuity). Overlay canvas for 2D text.
- Tools: still snapper + labelled contact sheet; `render.js` headless → ffmpeg in chunks.

### 5. Set and animal

- Room corner + enclosure from primitives; every script item built at start, hidden until cue.
- Animal as centre-line tube (or stick figure). Poses: path, fixed shape, or blend.

### 6. Shot list

`src/timeline.js`: one shot per sentence (split long sentences). Each shot: camera start/end, animal action, effects. Last shot returns to first camera; puff clears the set.

### 7. Check loop (do not skip)

Still from the middle of every shot → contact sheets → fix → repeat. Then sample fast actions every 0.15 s.

### 8. Sound and full render

Synthesize short SFX in code; mix with voice; full MP4. Optionally compare rhythm/framing to the reference at matching moments **without copying assets**.

## Suggested layout

```
project/
├── vo/script.json
├── vo/make_vo.py
├── audio/
├── data/vo.js
├── src/cues.js
├── src/core.js
├── src/room.js
├── src/animal.js
├── src/fx.js
├── src/timeline.js
├── tools/snap.js
├── render.js
├── make-audio.js
└── out/
```

## Open Generative AI note

Desktop **Maps** studio is for the separate map-explainer skill (2D satellite map). This coded-3D workflow stays a coding-agent skill until a shared three.js template is vendored. Version finished MP4s with the app's **Versions (v2)** bridge when useful.
