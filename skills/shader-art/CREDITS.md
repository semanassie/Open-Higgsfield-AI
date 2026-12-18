# Shader art credits

## Upstream (full library — not vendored into the app)

- [gokayfem/shader-skills](https://github.com/gokayfem/shader-skills) — MIT. Agent skill, GLSL modules, bundler, checker, showcases.
- [gokayfem/glsl-studies](https://github.com/gokayfem/glsl-studies) — MIT. Large catalog of GLSL ES 3.00 studies with previews.

Install or clone those repositories when an agent needs the complete toolset. This app does not redistribute their full trees.

## In-app curated presets

The twelve presets in `src/lib/shaderPresets.js` are **original compact fragments** written for Open Generative AI’s WebGL2 host (`mainImage` + `uSpeed` / `uIntensity`). They are inspired by common procedural categories (aurora, plasma, ripples, stars, SDF glow, Voronoi, kaleidoscope, tunnel, metaballs, noise terrain, checker warp, spiral) that appear across the Shadertoy / shader-skills / glsl-studies ecosystems, but they are not copies of individual upstream files.

If you later adapt a specific upstream study into a new preset, add its path, author, and MIT notice here before merging.
