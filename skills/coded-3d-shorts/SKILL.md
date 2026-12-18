---
name: coded-3d-shorts
description: Make a vertical (9:16) "build the perfect home for your pet" style Short entirely in code — no video or image model. Claude writes the script, builds a small three.js diorama, ties every moment to spoken words, and renders MP4 with a headless browser + ffmpeg. Use when the user wants a coded 3D short, a pet-home explainer Short, or a toon-ink diorama animated to voice-over.
---

# Coded 3D Shorts

You make a **105 to 110 second** vertical Short (1080×1920, 30 fps) where every frame is drawn by code. No video or image generation credits. The picture is a web page with one canvas and `window.renderOut(t)` as a **pure function of time**. A script opens the page in a hidden browser, asks for each frame, and pipes pixels to ffmpeg.

## Open Generative AI (preferred)

Desktop **VFX → Coded 3D Shorts** ships a **shared, locked studio** under [`assets/studio/`](assets/studio/):

- MuAPI fills only a **JSON brief** (`animal`, `props`, `beats`, `cues`) — never free Three.js.
- Electron copies the studio into userData, runs `voice.cjs` (edge-tts) + `render.cjs` (puppeteer-core + ffmpeg).
- Prop IDs and animal leads are whitelisted (`snake` | `fish` | `crab` | `hermit`).

Prefer that panel when the user wants a fill-the-set pet Short inside the app. Use this skill’s free-folder workflow only for **custom sets / animals** outside the whitelist, still keeping `renderOut(t)` pure and cue-driven.

## What you need (host)

- Node.js and **ffmpeg** on PATH
- Chrome or Edge (headless) via puppeteer-core
- **edge-tts** on PATH for real voice (silence placeholders if missing)
- Local **three** via `npm ci` / `npm install` in the studio folder (`ensure-vendor.cjs` copies `three.min.js`)

## Hard rules

1. **`renderOut(t)` is pure.** Same `t` → same frame. No clocks, no unseeded random, no frame-to-frame counters.
2. **No second is typed by hand.** Voice timestamps drive named cues. Change the voice and the film follows.
3. **Lead animal is a tube or stick figure.** Snake = tube; fish = tube + fins; crab = shell + stick legs. Skip furry four-leg leads.
4. **Contact sheets after every stage.** Most bugs are obvious in stills, not in code.
5. **Do not copy** a reference Short's script, art, logo, or voice. Measuring format is fine.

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
2. **Loops (~12 s each)** — when + visible problem → why → "so you add X" → how → name tag.
3. **False ending (~50–60%)** — "now it has everything" → ticks → "except…" → one more loop.
4. **Twist (~75%)** — looks like trouble but is normal; wrong reaction rewound; right response.
5. **Rule (last ~8 s)** — one-line rule, puff, empty set again.

## Shared studio layout

```
skills/coded-3d-shorts/assets/studio/
├── brief.json          # locked brief (app writes this)
├── index.html
├── voice.cjs           # edge-tts → audio/vo.wav + data/vo.json
├── make-audio.cjs      # SFX mix → audio/mix.wav
├── render.cjs          # stills | render via puppeteer + ffmpeg
├── ensure-vendor.cjs   # copy three.min.js
├── src/{core,room,animal,fx,timeline,boot}.js
└── tools/snap.cjs
```

## Custom / agent workflow

If extending beyond the whitelist, copy `assets/studio/` to a working folder, edit set/animal modules, keep the brief+cue contract, then:

```bash
node voice.cjs
node make-audio.cjs
node render.cjs stills
node render.cjs render --replace
```

Version finished MP4s with the app's **Versions (v2)** bridge when useful.
