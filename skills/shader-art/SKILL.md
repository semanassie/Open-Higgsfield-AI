---
name: shader-art
description: Curated WebGL2 shader presets in Open Generative AI VFX, plus guidance to use the full gokayfem/shader-skills library and glsl-studies catalog outside the app. Use when the user wants procedural GLSL previews, Shadertoy-style loops, or agent-authored shaders without free GLSL inside the product render path.
license: MIT
compatibility: Browser or desktop with WebGL2 for the VFX preset card. Full library needs a local clone of shader-skills (and optionally glsl-studies) plus a WebGL2 browser.
---

# Shader art

Two layers — same idea as Cinetic Kinetic vs the full Cinetic skill.

## App bridge (curated only)

Desktop / web **VFX** studio (`#vfx`) **Shader presets** card:

| Action | How |
|--------|-----|
| Plan | MuAPI `planShaderScene(prompt)` → `{ presetId, durationSec, uniforms }` |
| Preview | `createShaderPreview` WebGL2 host (`iTime`, `iResolution`, `uSpeed`, `uIntensity`) |
| Record | MediaRecorder on the canvas; desktop save via `threeExport.saveRecording` |

Code: `src/lib/shaderPresets.js`, `shaderPlanParse.js`, `shaderPlanClient.js`, `shaderScene.js`.

**Hard rule:** never inject agent-written GLSL into the app host. Only allowlisted `presetId` values. For custom shaders, work outside the app (below).

## Full library (agent, outside the app)

Install Shader Skills for coding agents:

```bash
npx skills add gokayfem/shader-skills
```

Or clone https://github.com/gokayfem/shader-skills and follow its README (bundler, checker, 275 GLSL helpers, showcases).

For a large reference catalog of single studies:

```bash
git clone https://github.com/gokayfem/glsl-studies.git
```

Open that repo’s offline gallery / individual `.glsl` files in a WebGL2 viewer. Do **not** vendor the whole catalog into Open Generative AI.

Ship finished custom shaders to Shadertoy or a local `studies.html`-style viewer. Optionally propose a new curated preset for the app (compact `mainImage`, only `uSpeed` / `uIntensity`) via a PR — still no free GLSL at runtime.

## Credits

See [CREDITS.md](CREDITS.md). App presets are original compact ports for the host contract; the full ecosystems are MIT upstream projects.
