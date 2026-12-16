"""Ecom product skit stub — Blender bpy builder driven by episode.json.

Run:
  blender -b -P build.py -- --episode episode.json --out scene.blend

This stub validates episode.json and writes a minimal EEVEE scene with
camera markers for the four default shots. Replace placeholders with real
geometry, product decals, and animation before final render.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

try:
    import bpy
except ImportError as exc:  # pragma: no cover
    raise SystemExit("build.py must run inside Blender (bpy missing)") from exc


def parse_args(argv):
    episode = "episode.json"
    out = "scene.blend"
    args = argv[:]
    if "--" in args:
        args = args[args.index("--") + 1 :]
    i = 0
    while i < len(args):
        if args[i] == "--episode" and i + 1 < len(args):
            episode = args[i + 1]
            i += 2
            continue
        if args[i] == "--out" and i + 1 < len(args):
            out = args[i + 1]
            i += 2
            continue
        i += 1
    return Path(episode), Path(out)


def load_episode(path: Path) -> dict:
    data = json.loads(path.read_text(encoding="utf-8"))
    if data.get("type") != "ecom":
        raise SystemExit("episode.type must be 'ecom'")
    shots = data.get("shots") or []
    if len(shots) < 4:
        raise SystemExit("episode needs at least 4 shots")
    frame = data.get("frame") or [720, 1280]
    if len(frame) != 2:
        raise SystemExit("episode.frame must be [width, height]")
    return data


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    return scene


def apply_episode(scene, data: dict):
    w, h = data["frame"]
    scene.render.resolution_x = int(w)
    scene.render.resolution_y = int(h)
    scene.render.fps = int(data.get("fps") or 30)
    scene.frame_start = 1
    scene.frame_end = int(data.get("totalFrames") or 524)

    bpy.ops.mesh.primitive_plane_add(size=4, location=(0, 0, 0))
    bpy.ops.object.light_add(type="SUN", location=(2, -2, 6))
    bpy.ops.object.camera_add(location=(0, -4.5, 1.6), rotation=(1.3, 0, 0))
    cam = bpy.context.object
    scene.camera = cam

    for shot in data["shots"]:
        mid = int((int(shot["start"]) + int(shot["end"])) / 2)
        scene.timeline_markers.new(name=str(shot.get("id") or mid), frame=mid)


def main():
    episode_path, out_path = parse_args(sys.argv)
    if not episode_path.is_file():
        raise SystemExit(f"episode.json not found: {episode_path}")
    data = load_episode(episode_path)
    scene = reset_scene()
    apply_episode(scene, data)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(out_path.resolve()))
    print(f"ecom build ok -> {out_path} ({data.get('title')})")


if __name__ == "__main__":
    main()
