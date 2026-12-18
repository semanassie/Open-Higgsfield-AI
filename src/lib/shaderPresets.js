/**
 * Curated single-pass WebGL2 presets (Shadertoy-style mainImage).
 * Original compact ports for the app host — see skills/shader-art/CREDITS.md.
 */

/** @typedef {{ id: string, title: string, tags: string[], defaultUniforms: Record<string, number>, source: string }} ShaderPreset */

const COMMON_UNIFORMS = Object.freeze({ uSpeed: 1, uIntensity: 0.85 });

const auroraRibbons = `void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
  float t = iTime * uSpeed;
  float band = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float y = uv.y + 0.18 * sin(uv.x * (2.5 + fi) + t * (0.7 + 0.15 * fi) + fi);
    band += smoothstep(0.08, 0.0, abs(y - 0.12 * fi + 0.15));
  }
  vec3 col = mix(vec3(0.02, 0.05, 0.12), vec3(0.2, 0.85, 0.55), band * uIntensity);
  col += vec3(0.15, 0.05, 0.35) * band * band;
  fragColor = vec4(col, 1.0);
}`;

const plasmaHaze = `void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = fragCoord / iResolution.xy;
  float t = iTime * uSpeed;
  float v = sin(uv.x * 6.0 + t) + sin(uv.y * 7.0 - t * 1.2)
    + sin((uv.x + uv.y) * 5.0 + t * 0.7);
  v = v * 0.25 + 0.5;
  vec3 col = mix(vec3(0.05, 0.02, 0.15), vec3(0.95, 0.35, 0.55), v * uIntensity);
  col = mix(col, vec3(0.2, 0.7, 0.95), smoothstep(0.4, 0.9, v));
  fragColor = vec4(col, 1.0);
}`;

const softRipples = `void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
  float t = iTime * uSpeed;
  float d = length(uv);
  float rip = sin(d * 28.0 - t * 4.0) * 0.5 + 0.5;
  rip *= smoothstep(0.9, 0.05, d);
  vec3 col = vec3(0.04, 0.08, 0.14) + vec3(0.3, 0.65, 0.95) * rip * uIntensity;
  fragColor = vec4(col, 1.0);
}`;

const starfieldDrift = `float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = fragCoord / iResolution.xy;
  float t = iTime * uSpeed * 0.15;
  vec3 col = vec3(0.02, 0.03, 0.08);
  for (float layer = 0.0; layer < 3.0; layer++) {
    vec2 p = uv * (40.0 + layer * 20.0) + vec2(t * (0.5 + layer), t * 0.2);
    vec2 id = floor(p);
    vec2 f = fract(p) - 0.5;
    float n = hash(id + layer * 17.0);
    float star = smoothstep(0.45, 0.0, length(f - (vec2(n, hash(id + 3.1)) - 0.5) * 0.4));
    star *= step(0.92, n);
    col += vec3(0.85, 0.9, 1.0) * star * (0.4 + 0.3 * layer) * uIntensity;
  }
  fragColor = vec4(col, 1.0);
}`;

const sdfOrbits = `float sdCircle(vec2 p, float r) { return length(p) - r; }
void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
  float t = iTime * uSpeed;
  float d = 1e5;
  for (int i = 0; i < 5; i++) {
    float a = t * (0.4 + 0.1 * float(i)) + float(i) * 1.2;
    vec2 c = vec2(cos(a), sin(a)) * (0.25 + 0.08 * float(i));
    d = min(d, sdCircle(uv - c, 0.06));
  }
  float glow = exp(-8.0 * abs(d)) * uIntensity;
  vec3 col = vec3(0.05, 0.06, 0.1) + vec3(0.4, 0.85, 0.95) * glow;
  fragColor = vec4(col, 1.0);
}`;

const voronoiCells = `vec2 hash2(vec2 p) {
  return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}
void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = fragCoord / iResolution.y;
  float t = iTime * uSpeed * 0.2;
  uv *= 4.0;
  vec2 i = floor(uv);
  vec2 f = fract(uv);
  float md = 8.0;
  for (int y = -1; y <= 1; y++)
  for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 o = hash2(i + g);
    o = 0.5 + 0.5 * sin(t + 6.28 * o);
    float d = length(g + o - f);
    md = min(md, d);
  }
  vec3 col = mix(vec3(0.08, 0.12, 0.2), vec3(0.55, 0.9, 0.75), (1.0 - md) * uIntensity);
  fragColor = vec4(col, 1.0);
}`;

const kaleidoBloom = `void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
  float t = iTime * uSpeed;
  float a = atan(uv.y, uv.x);
  float r = length(uv);
  a = mod(a + t * 0.3, 6.28318 / 6.0);
  a = abs(a - 3.14159 / 6.0);
  vec2 p = vec2(cos(a), sin(a)) * r;
  float v = 0.5 + 0.5 * sin(p.x * 12.0 + t) * sin(p.y * 10.0 - t);
  vec3 col = mix(vec3(0.1, 0.02, 0.15), vec3(0.95, 0.55, 0.2), v * uIntensity);
  fragColor = vec4(col, 1.0);
}`;

const tunnelPulse = `void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
  float t = iTime * uSpeed;
  float a = atan(uv.y, uv.x);
  float r = length(uv);
  float z = 1.0 / max(r, 0.05) + t;
  float rings = sin(z * 6.0) * 0.5 + 0.5;
  float spokes = sin(a * 8.0 + z) * 0.5 + 0.5;
  vec3 col = vec3(0.03, 0.04, 0.08)
    + vec3(0.3, 0.6, 1.0) * rings * spokes * uIntensity * smoothstep(1.2, 0.1, r);
  fragColor = vec4(col, 1.0);
}`;

const metaballGlow = `void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
  float t = iTime * uSpeed;
  float f = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 c = vec2(cos(t * (0.6 + 0.1 * fi) + fi), sin(t * (0.5 + 0.12 * fi) + fi * 1.7)) * 0.35;
    f += 0.08 / (0.001 + dot(uv - c, uv - c));
  }
  float m = smoothstep(0.8, 1.4, f * uIntensity);
  vec3 col = mix(vec3(0.05, 0.05, 0.1), vec3(0.2, 0.95, 0.75), m);
  fragColor = vec4(col, 1.0);
}`;

const noiseTerrain = `float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  float a = hash(i); float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0)); float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}
void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = fragCoord / iResolution.xy;
  float t = iTime * uSpeed * 0.1;
  float h = 0.0; float amp = 0.5;
  vec2 p = uv * 3.0 + vec2(t, 0.0);
  for (int i = 0; i < 4; i++) { h += noise(p) * amp; p *= 2.05; amp *= 0.5; }
  vec3 low = vec3(0.05, 0.12, 0.08); vec3 high = vec3(0.55, 0.75, 0.45);
  vec3 col = mix(low, high, h * uIntensity);
  fragColor = vec4(col, 1.0);
}`;

const checkerWarp = `void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
  float t = iTime * uSpeed;
  uv += 0.15 * vec2(sin(uv.y * 4.0 + t), cos(uv.x * 4.0 - t));
  vec2 g = floor(uv * 6.0);
  float c = mod(g.x + g.y, 2.0);
  vec3 col = mix(vec3(0.08, 0.09, 0.14), vec3(0.9, 0.55, 0.25) * uIntensity, c);
  fragColor = vec4(col, 1.0);
}`;

const gradientSpiral = `void mainImage(out vec4 fragColor, in vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * iResolution.xy) / iResolution.y;
  float t = iTime * uSpeed;
  float a = atan(uv.y, uv.x) + t * 0.5;
  float r = length(uv);
  float s = fract(a / 6.28318 * 3.0 + r * 4.0 - t * 0.3);
  vec3 col = mix(vec3(0.05, 0.1, 0.25), vec3(0.95, 0.4, 0.65), s * uIntensity);
  col *= smoothstep(1.1, 0.05, r);
  fragColor = vec4(col, 1.0);
}`;

/** @type {ShaderPreset[]} */
export const SHADER_PRESETS = Object.freeze([
    { id: 'aurora-ribbons', title: 'Aurora ribbons', tags: ['aurora', 'bands'], defaultUniforms: { ...COMMON_UNIFORMS }, source: auroraRibbons },
    { id: 'plasma-haze', title: 'Plasma haze', tags: ['plasma', 'color'], defaultUniforms: { ...COMMON_UNIFORMS }, source: plasmaHaze },
    { id: 'soft-ripples', title: 'Soft ripples', tags: ['water', 'rings'], defaultUniforms: { ...COMMON_UNIFORMS }, source: softRipples },
    { id: 'starfield-drift', title: 'Starfield drift', tags: ['space', 'stars'], defaultUniforms: { ...COMMON_UNIFORMS }, source: starfieldDrift },
    { id: 'sdf-orbits', title: 'SDF orbits', tags: ['sdf', 'glow'], defaultUniforms: { ...COMMON_UNIFORMS }, source: sdfOrbits },
    { id: 'voronoi-cells', title: 'Voronoi cells', tags: ['cells', 'pattern'], defaultUniforms: { ...COMMON_UNIFORMS }, source: voronoiCells },
    { id: 'kaleido-bloom', title: 'Kaleido bloom', tags: ['kaleidoscope'], defaultUniforms: { ...COMMON_UNIFORMS }, source: kaleidoBloom },
    { id: 'tunnel-pulse', title: 'Tunnel pulse', tags: ['tunnel'], defaultUniforms: { ...COMMON_UNIFORMS }, source: tunnelPulse },
    { id: 'metaball-glow', title: 'Metaball glow', tags: ['metaballs'], defaultUniforms: { ...COMMON_UNIFORMS }, source: metaballGlow },
    { id: 'noise-terrain', title: 'Noise terrain', tags: ['noise', 'terrain'], defaultUniforms: { ...COMMON_UNIFORMS }, source: noiseTerrain },
    { id: 'checker-warp', title: 'Checker warp', tags: ['pattern', 'warp'], defaultUniforms: { ...COMMON_UNIFORMS }, source: checkerWarp },
    { id: 'gradient-spiral', title: 'Gradient spiral', tags: ['spiral'], defaultUniforms: { ...COMMON_UNIFORMS }, source: gradientSpiral },
]);

export const SHADER_PRESET_IDS = Object.freeze(SHADER_PRESETS.map((p) => p.id));

export const UNIFORM_KEYS = Object.freeze(['uSpeed', 'uIntensity']);

export function getShaderPreset(id) {
    return SHADER_PRESETS.find((p) => p.id === id) || SHADER_PRESETS[0];
}

export function listShaderPresetMeta() {
    return SHADER_PRESETS.map(({ id, title, tags, defaultUniforms }) => ({
        id,
        title,
        tags: [...tags],
        defaultUniforms: { ...defaultUniforms },
    }));
}
