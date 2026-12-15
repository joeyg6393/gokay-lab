# gokay-lab

A private study copy that gathers six public projects by [gokayfem](https://github.com/gokayfem) in one place so we can view them and experiment. Each project sits in its own plain folder, copied unchanged from its source repository (no history, no submodules). Each project's own README and license files are kept intact.

Assembled on Dec 14, 2026 from shallow clones of the default branch of each source repository.

## License note

This repository is private and is meant only for our own viewing and experiments. video-to-blender, video-to-physics and anyvfx are MIT licensed. submerged-temple-loop ships an MIT license text from gokayfem's shader-skills but GitHub does not detect a license for it. after-rain and cloud-palace-dragon have no license at all. **Projects with no license are all rights reserved by gokayfem and are not cleared for public reuse.** Do not publish, redistribute, or ship anything built on those projects in a public video without asking gokayfem or rebuilding the work from scratch. Keep this repository private.

## Viewing

Run `./serve.sh` from this folder and open http://localhost:8080/ in a browser. The [index page](index.html) links every browser demo and the Blender skill galleries. Serving over http matters because the WebGL films load shaders and media with `fetch`, which can fail from `file://`.

## Projects

| Project | What it is | How to view or run | License | Source | Commit |
|---|---|---|---|---|---|
| [submerged-temple-loop](submerged-temple-loop/) | One-minute procedural underwater temple film drawn live by a WebGL shader: fish circle a sunken temple in deep blue water. | Serve, then open `submerged-temple-loop/index.html`. It starts on its own. Live version: https://gokayfem.github.io/submerged-temple-loop/ | No license detected by GitHub. The folder includes `shader-skills-LICENSE.txt` (MIT, Copyright 2026 gokayfem), but treat it as not cleared for public reuse unless gokayfem confirms. | https://github.com/gokayfem/submerged-temple-loop | e44eca2dee9633e221c5eee8ca9f6dffd49da891 |
| [after-rain](after-rain/) | A luna moth after rain. A 30-second real-time WebGL 2 short film with procedural 3D geometry (grown by WebAssembly at startup) and an original stereo score. | Serve, then open `after-rain/index.html` and press Play, or open `after-rain/index.html?autoplay=1` to start muted. Needs WebGL 2 and WebAssembly. Live version: https://gokayfem.github.io/after-rain/ | None (all rights reserved by gokayfem) | https://github.com/gokayfem/after-rain | 588499984a6b399e1280463f6464adda1723b001 |
| [cloud-palace-dragon](cloud-palace-dragon/) | A 53-bone articulated dragon flying, banking, landing and launching over a celestial cloud city, all computed in one procedural GLSL ES 3.00 fragment shader with no meshes or textures. | Serve, then open `cloud-palace-dragon/index.html`. Camera presets and phase buttons are in the on-screen panel. Live version: https://gokayfem.github.io/cloud-palace-dragon/ | None (all rights reserved by gokayfem) | https://github.com/gokayfem/cloud-palace-dragon | 03a8b97bc28104ccb16b6939ca2d63ab47953e24 |
| [anyvfx](anyvfx/) | Effect clips (a beam, a vortex, sparks, dust) rebuilt as single-pass Shadertoy-style WebGL2 shaders by an AI agent, measured from the reference GIF. | Serve, then open an example's `compare.html`, for example `anyvfx/examples/01-salt-flat-beam/compare.html`, which plays the reference beside the live shader. To use it as an agent skill, see `anyvfx/README.md` and `anyvfx/SKILL.md` (Python tools need `pip install -r anyvfx/requirements.txt`). | MIT (Copyright 2026 gokayfem) | https://github.com/gokayfem/anyvfx | 4dc4ac46ec7a788258864019280e9afbc832880c |
| [video-to-blender](video-to-blender/) | A coding-agent skill that turns a reference video, image or idea into an editable procedural Blender node system (Geometry Nodes, Shader Nodes, compositor), with a tested node-group library. | Not a browser demo. Read `video-to-blender/README.md` and browse `video-to-blender/gallery/`. Use it by pointing an agent (Claude Code, Codex and others) at the skill, as its README describes. Needs Blender. | MIT (Copyright 2026 gokayfem) | https://github.com/gokayfem/video-to-blender | bfeca3ff77d1468f3f9c6a801342cb6286e3f6b1 |
| [video-to-physics](video-to-physics/) | A coding-agent skill that turns a reference video, image or idea into a verified physics reconstruction in Blender: measure the clip, solve and benchmark real physics, verify it, and render it in the same scene. | Not a browser demo. Read `video-to-physics/README.md` and browse `video-to-physics/gallery/` and `video-to-physics/examples/`. Needs Blender and Python (`video-to-physics/requirements.txt`). | MIT (Copyright 2026 gokayfem) | https://github.com/gokayfem/video-to-physics | e2f78b7884a03116ff73a038ad6b87aaa382be50 |

## Files left out

Nothing was left out. The only files added are the top-level README.md, index.html, serve.sh and two preview stills in previews/, which are screenshots taken from the after-rain and cloud-palace-dragon demos because those repos include no preview images. Every tracked file of every source repository is included unchanged. The total is well under GitHub's limits (largest file is about 7.5 MB, 7.2 MiB), so no Git LFS or special `.gitattributes` was needed.

## Related

- [joeyg6393/first-song](https://github.com/joeyg6393/first-song), our fork of gokayfem's humpback whale film (also unlicensed).
- On the box, `/workspace/gokay-shader-repos/fetch_shaders.sh gokay-lab` pulls this repository on demand.
