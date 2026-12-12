⛱ Sandpit
==========

A playground for creative coding using JavaScript and the canvas element.

[![npm](https://img.shields.io/npm/v/sandpit.svg)](https://www.npmjs.com/package/sandpit)

![The flow field sketch: thousands of particles trace simplex noise in teal light](.github/images/flow-field.jpg)

Sandpit gives you a canvas, a loop, input, and a settings panel that lives in the URL. You write the drawing code with the browser's own canvas or WebGL API, and Sandpit does the setup that every sketch needs.

- **A sharp canvas at any size.** It fills its container, draws at the screen's pixel ratio, and resizes with the page. You draw in CSS pixels.
- **A loop with real time.** `loop` gets `elapsed` and `delta`, so motion runs at the same speed on 60Hz and 120Hz screens.
- **One input for mouse, touch, and pen,** with multitouch and pressure.
- **Settings that are also a link.** One object makes a typed control panel, and every value goes into the URL.
- **Pictures and video.** `save()` downloads a PNG, and `record()` downloads an MP4 with every frame.
- **Small.** The core is about 10 KB gzipped, with its dependencies. The panel and the video encoders load only when a sketch uses them.

**[Docs](https://sandpitjs.com/docs/)** · **[Sketches](https://sandpitjs.com/)** · **[Playground](https://sandpitjs.com/play/)** · [Why Sandpit?](https://sandpitjs.com/docs/why/)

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

For CodePen and friends, load the browser build. It adds a global `Sandpit`.

``` html
<script src="https://unpkg.com/sandpit@1"></script>
```

The [docs](https://sandpitjs.com/docs/) cover [settings](https://sandpitjs.com/docs/settings/), [hooks](https://sandpitjs.com/docs/hooks/), [input](https://sandpitjs.com/docs/input/), [WebGL](https://sandpitjs.com/docs/webgl/), [React](https://sandpitjs.com/docs/react/), [recipes](https://sandpitjs.com/docs/recipes/), and [upgrading from 0.x](https://sandpitjs.com/docs/upgrading/).



## Sketches

The [`site/sketches`](site/sketches) folder has seventeen sketches. Each one shows one idea, and uses only Sandpit and the browser. See them running at [sandpitjs.com](https://sandpitjs.com/), and open any of them in the editor.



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
