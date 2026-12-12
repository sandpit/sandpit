---
title: Why Sandpit
order: 1
---

Sandpit is for code that draws: generative art, interactive toys, data sketches, and the moving thing at the top of a landing page. It does the setup that every one of those needs, and then it gets out of the way.

### What it does for you

- **A sharp canvas at any size.** Sandpit fills its container, draws at the screen's pixel ratio, and resizes with the page. You always draw in CSS pixels, so `width / 2` is the middle on every screen.
- **A loop with real time.** `loop` gets `elapsed` and `delta` in milliseconds. Motion scaled by `delta` runs at the same speed on 60Hz and 120Hz screens. The loop pauses while the canvas is off screen, and `pause()` and `resume()` give you control.
- **One input for mouse, touch, and pen.** Positions are relative to the canvas. Multitouch and pressure work, and the page does not scroll while people draw.
- **Settings that are also a link.** One object makes a control panel, typed in TypeScript. Every value goes into the URL, so a link shows the exact sketch you see. With a `seed` setting, generative work is reproducible too.
- **Pictures and video.** `save()` downloads a PNG, and `record()` downloads an MP4. Recording runs the loop on a fixed clock, so the video has every frame even when the sketch is slow. Both work with WebGL.
- **The small helpers you write in every sketch.** Seeded random numbers, simplex noise, a 2D `Vector`, `lerp`, `map`, and `clamp`.

### What it does not do

Sandpit does not wrap the drawing API. `sandpit.context` is the browser's own `CanvasRenderingContext2D`, or a WebGL context. So everything on MDN applies, every canvas tutorial applies, and nothing you learn is specific to Sandpit.

It also has no scene graph, no shapes library, and no physics. Bring those if you need them.

### Compared to other ways to start

- **A bare canvas:** you write the resize handler, the pixel ratio math, the pointer handling, the loop timing, and the controls yourself, in every project. Sandpit is those parts, tested, in about 10 KB (gzipped, with its dependencies).
- **p5.js:** p5.js gives you its own drawing functions, global mode, and a large set of features for learning to code. Sandpit is smaller and more direct: you write standard canvas or WebGL code, with ES modules and TypeScript types.
- **A full engine (three.js, PixiJS):** use one when you need a scene graph, sprites, or 3D. Sandpit works well for the 2D and fragment-shader work in between.

### Where it fits in a project

- **A hero or a background.** Put a sandpit in any element with a size. Use `panel: false` and `queryable: false`, and the page gets a live sketch with no extra UI. The loop pauses while the sketch is off screen. See [Recipes](/docs/recipes/).
- **A figure in an article.** Explain an idea with a sketch that readers can push. Several sandpits can run on one page.
- **A React or Vue app.** `stop()` removes everything that Sandpit added, so it works in an effect with a cleanup. See [React](/docs/react/).
- **Your own practice.** Start a sketch in seconds, tune it with the panel, share the link, and save the output.

Sandpit loads the settings panel (Tweakpane) and the video encoders only when a sketch uses them. A sketch with `panel: false` that never records downloads only the core.

### See it

The [sketches](/) show one idea each, and each links to its source. Open any of them in the editor with **edit →**, or start from nothing in the [playground](/play/).
