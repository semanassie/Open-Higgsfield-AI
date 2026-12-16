# VR 360 pack prompts

Source of truth for the VR studio. Equirectangular 360° plates and RGB auxiliary maps. No invented facts about the scene — follow the user's brief.

## 1. Day 360

<!-- prompt:day -->
Generate an ultra-photorealistic equirectangular 360° VR environment plate of the scene described below. Full spherical panorama, seamless left-right wrap, level horizon, no stereoscopic pair, no UI chrome, no watermarks.

Camera: single 360° capture from a fixed viewpoint inside the space. Keep vertical lines straight. Maintain consistent lighting, materials, and geometry so later edits can relight and extract depth/normals from this exact plate.

Style: documentary architecture photography, sharp detail, natural daylight through windows or openings, believable materials.

Scene brief:
{{BRIEF}}
<!-- /prompt:day -->

## 2. Evening aurora

<!-- prompt:evening -->
Edit the reference equirectangular 360° plate into a night / evening version of the SAME geometry and camera. Do not change furniture layout, architecture, or viewpoint.

Lighting: warm practicals (stove, lamps) as motivated sources; cool exterior night through windows. If the view supports it, add a subtle green aurora borealis in the sky while keeping reflections and window glass believable.

Keep seamless 360 wrap and equirectangular projection. Photoreal, no text overlays.
<!-- /prompt:evening -->

## 3. Metric depth

<!-- prompt:depth -->
From the reference 360° plate, generate a pixel-aligned metric depth map as an equirectangular image. Encode distance as a continuous grayscale: near surfaces bright / white, far surfaces dark / black, no color, no textures, no edges drawn as outlines.

Strict 1:1 alignment with the reference. Seamless 360 wrap. Pure depth visualization only.
<!-- /prompt:depth -->

## 4. Surface normals

<!-- prompt:normals -->
From the reference 360° plate, generate a pixel-aligned camera-space 3D surface normal map as an equirectangular RGB image. Encode XYZ normals into RGB channels (standard OpenGL-style visualization: purple/cyan/green palette). Strip lighting, shadows, and albedo — only orientation.

Strict 1:1 alignment with the reference. Seamless 360 wrap.
<!-- /prompt:normals -->

## 5. Emissive glow

<!-- prompt:emissive -->
From the reference 360° plate, generate an equirectangular emissive / glow isolation map. Pure black background; only light-emitting elements remain (fire, lamps, screens, aurora, neon). No albedo of non-emissive surfaces.

Strict 1:1 alignment. Seamless 360 wrap.
<!-- /prompt:emissive -->

## 6. Occlusion fill

<!-- prompt:occlusion -->
From the reference 360° plate, erase the interior architecture and furniture as if transparent (occlusion removal / fill). Reconstruct a continuous outdoor landscape (or exterior view) behind the removed cabin/structure, matching perspective and lighting. Equirectangular seamless 360.

Do not leave holes; inpaint the full sphere where the erased objects were.
<!-- /prompt:occlusion -->
