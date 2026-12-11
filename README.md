⛱ Sandpit
==========

A playground for creative coding using JavaScript and the canvas element.

[![npm](https://img.shields.io/npm/v/sandpit.svg)](https://www.npmjs.com/package/sandpit)

![The flow field sketch: thousands of particles trace simplex noise in teal light](.github/images/flow-field.jpg)

Sandpit gives you a canvas, a loop, input, and a settings panel, so you can get straight to making pretty things. Settings live in the URL, so you can share a sketch exactly as you see it by copying the link.

- [Getting started](#getting-started)
- [Sketches](#sketches)
- [Settings](#settings)
- [Hooks](#hooks)
- [Properties and methods](#properties-and-methods)
- [Input](#input)
- [Helpers](#helpers)
- [WebGL](#webgl)
- [React](#react)
- [Upgrading from 0.x](#upgrading-from-0x)
- [Development](#development)

---

## Getting started

``` shell
npm install sandpit
```

Then make a sketch:

``` js
import Sandpit from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  radius: { value: 40, min: 5, max: 200 },
  color: { value: '#ffd166', color: true },
})

sandpit.loop = ({ elapsed }) => {
  const { context, width, height } = sandpit
  sandpit.fill('#111')
  context.fillStyle = settings.color
  context.beginPath()
  context.arc(width / 2, height / 2, settings.radius * (1 + Math.sin(elapsed / 500) / 4), 0, Math.PI * 2)
  context.fill()
}

sandpit.start()
```

Celebrate. You are a success.

Sandpit fills its container, so give the container a size, for example `#app { position: fixed; inset: 0 }`.

For a new project, [Vite](https://vite.dev/) is a fast way to start: `npm create vite@latest`, then `npm install sandpit`.

### Sticking with the script tag

For CodePen and friends, load the browser build. It adds a global `Sandpit`.

``` html
<script src="https://unpkg.com/sandpit@1"></script>
<script>
  const sandpit = new Sandpit('body', Sandpit.CANVAS)
</script>
```

Browser support: current versions of Chrome, Edge, Firefox, and Safari.



## Sketches

The [`site`](site) folder has ten sketches, and the source of each one is a good place to start. They use only Sandpit and the browser.

- [Flow field](site/sketches/flow/main.ts): thousands of particles follow simplex noise.
- [Domain warp](site/sketches/warp/main.ts): noise that warps noise, in a WebGL2 shader.
- [Reaction–diffusion](site/sketches/reaction/main.ts): a Gray–Scott model on the GPU. Draw to seed it.
- [Contours](site/sketches/contours/main.ts): marching squares over moving noise.
- [Circle packing](site/sketches/packing/main.ts): a tap writes a new seed to the settings, and the URL.
- [Voronoi](site/sketches/voronoi/main.ts): drifting cells drawn as fine line art, in a WebGL2 shader.
- [Dots](site/sketches/dots/main.ts): a grid of springs that the pointer pushes.
- [Particles](site/sketches/particles/main.ts): seeded particles with vectors.
- [Paint](site/sketches/paint/main.ts): multitouch drawing with pressure and symmetry.
- [Marbles](site/sketches/marbles/main.ts): liquid glass marbles that roll with device tilt, with the pointer as a fallback.

Run them with `bun run dev`. See [Development](#development).



## Settings

`sandpit.settings()` makes a settings panel (with [Tweakpane](https://tweakpane.github.io/docs/)) and returns a live object of the values. Define each value once, then read it, and write it, from the same place.

``` js
const settings = sandpit.settings({
  count: { value: 50, min: 1, max: 200, step: 1 },  // slider
  speed: 2,                                          // shorthand for { value: 2 }
  trails: true,                                      // checkbox
  label: 'hello',                                    // text field
  tint: { value: '#ff00ff', color: true },           // color picker
  shape: { value: ['circle', 'square'] },            // dropdown, first item is the default
  size: { value: { Small: 4, Large: 16 } },          // dropdown with labels
})

settings.count    // 50, and it follows the slider
settings.speed = 5 // moves the slider and updates the URL
```

In TypeScript, the values are typed from the definitions: `settings.count` is a `number` and `settings.shape` is `'circle' | 'square'`.

Options for each setting:

- `min`, `max`, `step`: limits for numbers.
- `color: true`: shows a color picker for a CSS color string.
- `sticky: true`: always starts from the default, and ignores the URL.
- `editable: false`: shows the value, but people cannot change it.

**Sharing.** Sandpit writes the settings to the URL as they change, and reads them back on load. A link like `?count=120&shape=square` opens the sketch with those values. Turn this off with `new Sandpit('#app', '2d', { queryable: false })`. Use `sandpit.clearQueryString()` to remove the settings from the URL.

**Buttons.** The panel has a `clear` button, which clears the canvas, and a `reset` button, which restores every default and then calls your `reset` hook. Hide them with `sandpit.settings(definitions, { clear: false, reset: false })`.

Calling `settings()` again replaces the panel.



## Hooks

Assign the hooks you need. Sandpit calls them for you.

``` js
sandpit.setup = () => {}                       // once, before the first frame
sandpit.loop = ({ frame, elapsed, delta }) => {} // every frame
sandpit.resize = ({ width, height }) => {}     // after the canvas changes size (this clears it)
sandpit.touch = (event) => {}                  // a pointer goes down
sandpit.move = (event) => {}                   // a pointer moves
sandpit.release = (event) => {}                // a pointer goes up or is cancelled
sandpit.change = (name, value) => {}           // a setting changes
sandpit.reset = () => {}                       // after the reset button restores the defaults
sandpit.orientation = ({ alpha, beta, gamma }) => {} // see enableOrientation()
```

`loop` receives the frame number, the milliseconds since the first frame (`elapsed`), and the milliseconds since the previous frame (`delta`). Multiply motion by `delta` so it moves at the same speed on 60Hz and 120Hz screens.



## Properties and methods

``` js
new Sandpit(container, type, options)
```

- `container`: a selector or an element. If it is a `<canvas>`, Sandpit draws on it. If not, Sandpit adds a canvas that fills it.
- `type`: `'2d'`, `'webgl'`, or `'webgl2'`. `Sandpit.CANVAS`, `Sandpit.WEBGL`, and `Sandpit.WEBGL2` also work.
- `options`:
  - `retina` (default `true`): draws at the screen's pixel ratio, so lines stay sharp.
  - `queryable` (default `true`): keeps settings in the URL.
  - `stats` (default `false`): shows a frame rate meter.

Properties:

- `context`: the rendering context for your type.
- `canvas`: the canvas element.
- `width`, `height`: the canvas size in CSS pixels. You always draw in CSS pixels, whatever the pixel ratio.
- `frame`: how many frames have run.
- `input`: pointers and orientation. See [Input](#input).
- `autoClear` (default `false`): clears the canvas before each frame.
- `debug` (default `false`): logs setting changes to the console.

Methods:

- `start()`: starts the input listeners, runs `setup`, and starts the loop.
- `stop()`: stops the loop and removes everything Sandpit added: listeners, the settings panel, the stats meter, and the canvas (unless you passed your own). To start again, make a new Sandpit.
- `settings(definitions, controls?)`: see [Settings](#settings).
- `fill(color)`: fills the canvas with any CSS color, like `'#000'` or `'oklch(70% 0.1 200)'`. 2D only.
- `clear()`: clears the canvas.
- `random(seed?)`: returns a random function that gives the same sequence for the same seed.
- `enableOrientation()`: see below.
- `clearQueryString()`: removes the settings from the URL.



## Input

Sandpit uses Pointer Events, so mouse, touch, and pen work the same way. Positions are in CSS pixels, relative to the canvas.

``` js
sandpit.input.x, sandpit.input.y // the first pointer, or undefined
sandpit.input.pressed            // true while any pointer is down
sandpit.input.inFrame            // true while a mouse is over the canvas
sandpit.input.touches            // every pointer: { id, type, x, y, previousX, previousY, force, pressed }
```

`force` is the pressure from 0 to 1. Sandpit stops the browser from scrolling or zooming when people draw on the canvas, and the rest of the page still scrolls.

### Orientation

Device orientation is opt-in. iOS asks people for permission, so call `enableOrientation()` from a tap or click:

``` js
button.addEventListener('click', async () => {
  if (await sandpit.enableOrientation()) {
    sandpit.orientation = ({ beta, gamma }) => { /* tilt things */ }
  }
})
```

The latest reading is also in `sandpit.input.orientation`.



## Helpers

``` js
import { Vector, createNoise, randomBetween, randomFrom, lerp, clamp, map, TWO_PI, HALF_PI, QUARTER_PI } from 'sandpit'
```

`Vector` is a 2D vector. Its methods change it in place and chain, so use `clone()` to keep the original:

``` js
const velocity = Vector.fromAngle(Math.PI / 4, 2)
position.add(velocity).limit(10)
const distance = position.distance(target)
```

It has `set`, `clone`, `add`, `subtract`, `multiply`, `divide` (with a vector or a number), `length`, `setLength`, `addLength`, `normalize`, `limit`, `angle`, `rotate`, `distance`, `dot`, `lerp`, `equals`, and `toArray`.

The random helpers take an optional random function, so they work with seeds:

``` js
const random = sandpit.random('my-seed')
randomBetween(0, sandpit.width, random)
randomFrom(['red', 'green', 'blue'], random)
```

`createNoise` makes smooth simplex noise, which gives values from -1 to 1 that change gradually. Leave out `z` for 2D noise, or use it as time to animate:

``` js
const noise = createNoise(sandpit.random('my-seed'))
const angle = noise(x * 0.005, y * 0.005, elapsed / 4000) * Math.PI
```

The math helpers are also grouped as `Mathematics`, and the browser build has `Sandpit.Vector` and `Sandpit.Mathematics`.



## WebGL

Use `'webgl'` or `'webgl2'`, and `sandpit.context` is the WebGL context. Sandpit sizes the drawing buffer and sets the viewport when the canvas changes size. See [the domain warp sketch](site/sketches/warp/main.ts).



## React

A sandpit owns its canvas and loop, so create it in an effect and stop it in the cleanup:

``` tsx
function Sketch() {
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!container.current) return
    const sandpit = new Sandpit(container.current, '2d', { queryable: false })
    sandpit.loop = () => { /* draw */ }
    sandpit.start()
    return () => sandpit.stop()
  }, [])
  return <div ref={container} style={{ position: 'fixed', inset: 0 }} />
}
```

`stop()` removes everything, so this works with StrictMode, which mounts components twice in development. Pass changing props into the sketch through refs. Most React apps own the URL, so `queryable: false` is a good default. See [the React example](site/react/main.tsx) for a reusable `useSandpit` hook.



## Upgrading from 0.x

Sandpit 1.0 keeps the same shape (make a sandpit, assign hooks, call `start()`), and changes some details:

- **Settings:** `sandpit.settings = {...}` is now `const settings = sandpit.settings({...})`. Read values from the object it returns. The `clear` and `reset` keys are now the second argument. Settings write to the URL with `replaceState`, so they no longer fill the browser history.
- **Time:** `sandpit.time` is now `sandpit.frame`. `loop` also receives `elapsed` and `delta` in milliseconds.
- **Input:** positions are relative to the canvas, not the page. `input.touches` is always an array, and each touch has `pressed`. Hooks receive a `PointerEvent`. `focusTouchesOnCanvas` is gone; the canvas now always stops scrolling and zooming.
- **Orientation:** `accelerometer` is now `orientation`, and it starts only after `enableOrientation()`. `input.accelerometer` is now `input.orientation`, with `alpha`, `beta`, and `gamma`.
- **Resize:** Sandpit always resizes the canvas, then calls your `resize` hook. Before, your hook replaced the resize. `change()` is no longer called on resize or clear.
- **Size:** `width` and `height` are read-only. Size the canvas with CSS.
- **Removed:** `get(url)` (use `fetch`), `Color` (use CSS colors such as `oklch()` or `color-mix()`), `Is`, `Stats` (use the `stats` option), `setupStats()`, `resizeCanvas()`, and the IE11 build.
- **Vector:** Sandpit has its own `Vector` instead of Victor. Most methods match, and `multiply` and `divide` also take a number.
- **Packages:** the npm package is ESM only. Use the browser build (`unpkg.com/sandpit@1`) for script tags.

Seeds give the same random numbers as before, so `sandpit.random('my-seed')` matches 0.x.



## Development

Sandpit uses [Bun](https://bun.sh/).

``` shell
bun install
bun run dev        # the site, sketches, and docs, at http://localhost:4321
bun run build:site # build the site into dist-site
bun run deploy     # build the site and deploy it to Cloudflare
bun test           # tests
bun run check      # typecheck, tests, and build
```

Pushes to `main` deploy the site to [sandpitjs.com](https://sandpitjs.com/) after the checks pass. The deploy uses the `CLOUDFLARE_API_TOKEN` repository secret.

[Contributions](CONTRIBUTING.md), [issues](https://github.com/sandpit/sandpit/issues), and seeing the rad stuff you've made are all 100% welcome.

The original inspiration for Sandpit was [Sketch.js](https://github.com/soulwire/sketch.js), by [soulwire](https://soulwire.co.uk/).



## Who's behind it?

- Charlie Gleason [@superhighfives](https://twitter.com/superhighfives/)
- Glen Maddern [@glenmaddern](https://twitter.com/glenmaddern/)
