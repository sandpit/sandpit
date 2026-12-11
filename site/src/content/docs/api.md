---
title: Properties and methods
order: 3
---

```js
new Sandpit(container, type, options)
```

- `container`: a selector or an element. If it is a `<canvas>`, Sandpit draws on it. If not, Sandpit adds a canvas that fills it.
- `type`: `'2d'`, `'webgl'`, or `'webgl2'`. `Sandpit.CANVAS`, `Sandpit.WEBGL`, and `Sandpit.WEBGL2` also work.
- `options`:
  - `retina` (default `true`): draws at the screen's pixel ratio, so lines stay sharp.
  - `queryable` (default `true`): keeps settings in the URL.
  - `stats` (default `false`): shows a frame rate meter.
  - `panel` (default `true`): shows the settings panel. With `false`, Sandpit does not load Tweakpane.

Properties:

- `context`: the rendering context for your type.
- `canvas`: the canvas element.
- `width`, `height`: the canvas size in CSS pixels. You always draw in CSS pixels, whatever the pixel ratio.
- `frame`: how many frames have run.
- `input`: pointers and orientation. See [Input](/docs/input/).
- `autoClear` (default `false`): clears the canvas before each frame.
- `debug` (default `false`): logs setting changes to the console.

Methods:

- `start()`: starts the input listeners, runs `setup`, and starts the loop.
- `stop()`: stops the loop and removes everything Sandpit added: listeners, the settings panel, the stats meter, and the canvas (unless you passed your own). To start again, make a new Sandpit.
- `settings(definitions, controls?)`: see [Settings](/docs/settings/).
- `fill(color)`: fills the canvas with any CSS color, like `'#000'` or `'oklch(70% 0.1 200)'`. 2D only.
- `clear()`: clears the canvas.
- `random(seed?)`: returns a random function that gives the same sequence for the same seed.
- `enableOrientation()`: see below.
- `clearQueryString()`: removes the settings from the URL.
