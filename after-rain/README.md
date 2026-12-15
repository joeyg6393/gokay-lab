# After Rain

[Watch After Rain](https://gokayfem.github.io/after-rain/) · [Read the GLSL](./shaders)

A bead of water releases its grip on a fern. A luna moth opens her wings and climbs into the moonlight.

This 30-second short is drawn in real time in a WebGL 2 canvas. At startup, WebAssembly grows the geometry and draws the wing relief maps in memory. The only recorded media is the 48 kHz stereo soundtrack. Every view, including the opening frame and the scene refracted through the hanging drop, is generated in the browser.

## Playback

Press Play or click the scene. Use a browser with WebGL 2, hardware acceleration, floating-point color buffers and WebAssembly. The player follows the audio clock at 24 frames per second. Desktop rendering goes up to 1920 × 1080. The renderer reduces resolution and sampling if the device falls behind. On touch devices it starts with a smaller buffer.

| Key | Action |
| --- | --- |
| Space or K | Play, pause or replay |
| Left or right | Move one second |
| Shift + left or right | Move one frame while paused |
| Home or End | Go to the first or last frame |
| M | Toggle sound |
| F | Toggle fullscreen where supported |

[Start muted](https://gokayfem.github.io/after-rain/?autoplay=1) for an automatic start. The controls disappear during playback.

## Rendering

* [Scene generation](./scene/geometry.h) builds articulated legs, tapered strands of pile, antennae, wing surfaces, marginal scales, wet fronds and the branching canopy. [The camera](./scene/camera.h) follows the same flight path and wing model as the shaders.
* [Movement](./shaders/movement.glsl) and [vertex deformation](./shaders/geometry.glsl) drive the wing strokes, tail torsion, recoil of the fern, capillary neck and foot contact. The [surface vertex stage](./shaders/scene.vert) updates the normals as the wings bend.
* [Surface shading](./shaders/skin.frag) handles the corneal facets, pigment, individual scale beds, raised veins, transmitted light, water interfaces and shadowing. A second view rendered from the drop supplies the refracted scene.
* [The forest](./shaders/forest.frag) integrates light through the canopy. Two depth maps track nearby geometry and distant branches separately. [The flight pass](./shaders/expose.frag) combines up to six wing poses per frame against the depth of the rest of the scene.
* [The renderer](./render.js) assembles GLSL stages and manages HDR targets. [The final pass](./shaders/print.frag) combines six levels of defocus and light scatter before mapping to display color. [The player](./player.js) handles sound, timing and user input.

## Run locally

Serve the repository root over HTTP. The browser fetches the shader modules, so opening the HTML directly from disk will fail.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost](http://127.0.0.1:8000/). Edit the GLSL files and reload to try changes. There is no package manager or application server to configure.

The compiled scene module is included. After editing the C++ generator, rebuild it from the repository root with Zig 0.13.0 on your path.

```sh
bash scene/build.sh
```

This produces `forest.wasm` with no host imports. If you change the shared movement equations, keep [the camera copy](./scene/movement.h) and [the GPU copy](./shaders/movement.glsl) in step.
