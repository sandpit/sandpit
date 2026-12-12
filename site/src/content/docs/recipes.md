---
title: Recipes
order: 8
---

Short answers to common jobs. Each one links to a sketch that uses it.

### Seeded art that you can share

Make a random function from a `seed` setting, and use it for every random choice. The same seed always gives the same picture, and the seed is in the URL. A tap can write a new seed, which updates the URL and calls `change`.

```js
const settings = sandpit.settings({ seed: 'hello' })
let random = sandpit.random(settings.seed)

sandpit.change = (name) => {
  if (name === 'seed') random = sandpit.random(settings.seed)
}
sandpit.touch = () => {
  settings.seed = Math.random().toString(36).slice(2, 8)
}
```

See [Circle packing](/sketches/packing/) and [Truchet tiles](/sketches/truchet/).

### Trails

Do not clear the canvas. Instead, cover it with a translucent rectangle each frame, so old drawing fades out.

```js
sandpit.loop = () => {
  const { context, width, height } = sandpit
  context.fillStyle = 'rgb(10 10 10 / 0.2)'
  context.fillRect(0, 0, width, height)
  // draw this frame
}
```

A lower alpha gives longer trails. Very low values can leave a faint gray ghost, because each color channel has only 256 steps. See [Flow field](/sketches/flow/) and [Flock](/sketches/flock/).

### A video that loops perfectly

Make every motion repeat in one period, then record exactly one period. While it records, Sandpit runs the loop on a fixed clock, so `elapsed` moves by `1000 / fps` each frame.

```js
const PERIOD = 4 // seconds

sandpit.loop = ({ elapsed }) => {
  const turn = (elapsed / 1000 / PERIOD) % 1 // 0 to 1, once per period
  // draw with Math.sin(turn * TWO_PI), or anything else that repeats each turn
}

sandpit.touch = () => sandpit.record({ frames: PERIOD * 30, fps: 30, name: 'loop' })
```

See [Pendulum wave](/sketches/pendulums/).

### A sketch in one part of a page

Give the container a size, and Sandpit fills it. For a background that people do not touch, turn off the panel and the URL, and let pointer events go through to the page.

```html
<div id="hero" style="position: relative; height: 60vh">
  <div id="sketch" style="position: absolute; inset: 0; pointer-events: none"></div>
  <h1 style="position: relative">Hello</h1>
</div>
```

```js
const sandpit = new Sandpit('#sketch', '2d', { panel: false, queryable: false })
```

While the canvas is off screen, Sandpit pauses the loop, so a sketch that people scrolled past does not use the CPU. Turn this off with `pauseOffscreen: false`, for example for a simulation that must keep its time.

The canvas stops touch scrolling, so people can draw on it. If the sketch is interactive and fills the width of a phone screen, leave some page around it that people can scroll with.

### The panel in development only

`panel: false` hides the panel, and Sandpit does not download Tweakpane. Your settings still work. With Vite, show the panel only in development:

```js
const sandpit = new Sandpit('#app', '2d', { panel: import.meta.env.DEV })
```

### More than one sandpit on a page

Each sandpit has its own canvas, loop, and input. Their settings share the page URL, so two sandpits with a setting of the same name read and write the same value. Give the settings different names, or use `queryable: false` for all but one.

### Drawing with the pointer

`input.touches` has each pointer's position and its position at the previous pointer event (`previousX`, `previousY`). Draw in the `move` hook, so each line joins two events and fast strokes have no gaps.

```js
sandpit.move = (event) => {
  const touch = sandpit.input.touches.find(({ id }) => id === event.pointerId)
  if (!touch?.pressed) return
  const { context } = sandpit
  context.lineWidth = 1 + touch.force * 8
  context.beginPath()
  context.moveTo(touch.previousX, touch.previousY)
  context.lineTo(touch.x, touch.y)
  context.stroke()
}
```

See [Paint](/sketches/paint/) and [Life](/sketches/life/).

### Layouts that follow the size

Setting a canvas size clears it, and Sandpit calls `resize` after that. Build layouts in one function, and call it from `setup` and `resize`:

```js
function layout () { /* use sandpit.width and sandpit.height */ }
sandpit.setup = layout
sandpit.resize = layout
```

See [Dots](/sketches/dots/) and [Life](/sketches/life/).

### Pause and play

`pause()` stops the loop and keeps the last frame on the canvas. `resume()` starts it again. A button can toggle it:

```js
button.addEventListener('click', () => {
  if (sandpit.paused) sandpit.resume()
  else sandpit.pause()
})
```

### Reduced motion

Some people ask their system for less motion. Check for this, and draw a still frame for them:

```js
const still = matchMedia('(prefers-reduced-motion: reduce)').matches

function draw (elapsed) { /* draw */ }

sandpit.loop = ({ frame, elapsed }) => {
  if (!still || frame === 0) draw(elapsed)
}
// A resize clears the canvas, so draw the still frame again
sandpit.resize = () => {
  if (still) draw(0)
}
```

With `autoClear` off, the canvas keeps the last frame that you drew.
