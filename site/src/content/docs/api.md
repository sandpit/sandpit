---
title: Properties and methods
order: 4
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
  - `pauseOffscreen` (default `true`): pauses the loop while the canvas is off screen, and starts it again when the canvas scrolls back into view. A canvas in a hidden container (`display: none`, or no size) counts as off screen.

Properties:

- `context`: the rendering context for your type.
- `canvas`: the canvas element.
- `width`, `height`: the canvas size in CSS pixels. You always draw in CSS pixels, whatever the pixel ratio.
- `frame`: how many frames have run.
- `paused`: `true` after `pause()`, or while the canvas is off screen.
- `input`: pointers and orientation. See [Input](/docs/input/).
- `autoClear` (default `false`): clears the canvas before each frame.
- `debug` (default `false`): logs setting changes to the console.

Methods:

- `start()`: starts the input listeners, runs `setup`, and starts the loop.
- `stop()`: stops the loop and removes everything Sandpit added: listeners, the settings panel, the stats meter, and the canvas (unless you passed your own). To start again, make a new Sandpit.
- `pause()`: pauses the loop until `resume()`. The canvas keeps the last frame, and the input hooks still run. A resize still clears the canvas, and still calls `resize`, so draw there if a paused sketch must keep its picture. A paused sketch stays paused when it scrolls back into view.
- `resume()`: starts the loop again. `elapsed` does not count the time while the sketch was paused or off screen.
- `settings(definitions, controls?)`: see [Settings](/docs/settings/).
- `fill(color)`: fills the canvas with any CSS color, like `'#000'` or `'oklch(70% 0.1 200)'`. 2D only.
- `clear()`: clears the canvas.
- `save(name?)`: downloads the next frame as a PNG, named `sandpit.png` by default. It works for WebGL too. While the sketch is paused, it saves the canvas at once (a WebGL sketch draws one frame first, with a `delta` of 0).
- `record(options?)`: records the loop as an MP4 and downloads it. Options: `format` (`'mp4'` or `'gif'`, default `'mp4'`), `frames` (default `90`), `fps` (default `30`), `width` (the largest width in pixels, default `640`), and `name` (default `'sandpit'`). While it records, the loop runs on a fixed clock, so `delta` is `1000 / fps` and the file has every frame. Browsers that cannot encode H.264 video make a GIF. The `<script>` build loads the MP4 encoder from jsDelivr the first time a sketch records. GIFs of busy sketches can be large, so use a smaller `width` or `fps` for them. It returns a promise that resolves after the download starts.
- `random(seed?)`: returns a random function that gives the same sequence for the same seed.
- `enableOrientation()`: see below.
- `clearQueryString()`: removes the settings from the URL.
