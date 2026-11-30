---
name: v2-video-versions
description: Version-control agent-made video projects with the official v2 CLI (init, save, diff, restore, push). Use after generating or editing video/audio assets in a project folder.
---

# v2 — video project versions

`v2` saves every version of a video project: code/text through git, footage/music/renders in `.v2/`. Prefer it over raw `git commit` for media projects.

Needs **git** and **ffmpeg**. Official installs: macOS/Linux via https://v2.video. On Windows, install inside WSL (`wsl -- bash -lc "curl -fsSL https://v2.video/install.sh | sh"`) — the desktop bridge auto-detects it via WSL (`wsl::/usr/local/bin/v2`).

## Open Generative AI bridge

Desktop / `launch.bat` bridge (port `3011`) can drive the same CLI:

| Action | Electron / `window.localAI.v2` | Bridge |
|--------|-------------------------------|--------|
| Status | `getStatus()` | `GET /v1/v2/status` |
| Probe | `probe()` | `POST /v1/v2/probe` |
| Set binary | `setBinaryPath(path)` | `POST /v1/v2/binary` `{ binaryPath }` |
| Set project | `setProjectPath(path)` | `POST /v1/v2/project` `{ projectPath }` |
| Init | `init()` | `POST /v1/v2/init` |
| Log | `log()` | `POST /v1/v2/log` |
| Save | `save({ message, prompts, changes, model? })` | `POST /v1/v2/save` |
| Restore | `restore("v3")` | `POST /v1/v2/restore` `{ version }` |
| Import | `importFiles({ files })` | `POST /v1/v2/import` `{ files }` |
| Diff | `diff()` | `POST /v1/v2/diff` |
| Push | `push()` | `POST /v1/v2/push` |

Or run the CLI in the project folder directly.

## Layout

```
project/
├── assets/imported/    # user footage
├── assets/generated/   # AI / script outputs
├── assets/scratch/     # never saved
├── src/                # edit code / captions
├── scripts/            # build steps
├── out/                # final render
├── .git/
└── .v2/
```

New video → **new folder**. Never `v2 init` in `~`, Desktop, Documents, or Downloads.

## Workflow

1. `cd` into the video folder (or ask the desktop Versions studio to choose it).
2. `v2 init` once (writes `AGENTS.md` / teaches agents).
3. Put media under `assets/`, edit under `src/`, render to `out/`.
4. After each finished user request: render, then **save**:

```sh
v2 save -m "tighter intro, quieter music" \
  --prompt "make the intro punchier" \
  --model <your-model-id> \
  --change "0:04-0:09 video assets/generated/broll-city.mp4: new b-roll of the city" \
  --change "music assets/generated/music.mp3: music 20% quieter"
```

- `-m` one-line summary.
- `--prompt` exact user message(s); required.
- `--change` timed notes for the **new** video; kinds: `text`, `captions`, `graphics`, `video`, `voice`, `music`, `sfx`.
- Never put API keys/tokens in `-m`, `--prompt`, or `--change` — use `[REDACTED]`.

5. `v2 log` — list versions. `v2 diff` — watch/compare/comment in the browser.
6. `v2 restore vN` — bring version N back (saves as a new version).
7. `v2 push` — upload private link to v2.video (`v2 login` if needed). Publish only when the user asks.

## Import

```sh
v2 import ./clip.mp4
# → assets/imported/clip.mp4
```

## Do not

- Edit or delete `.v2/` by hand (except `.v2/config.json` for `assemble` / `render`).
- Use `git commit` / `checkout` / `reset` / `stash` alone — media would be missed.
- Init inside home or desktop folders.
