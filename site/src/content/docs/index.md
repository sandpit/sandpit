---
title: Getting started
order: 0
---

Sandpit gives you a canvas, a loop, input, and a settings panel that lives in the URL. You write the drawing code with the browser's own canvas or WebGL API. [Why Sandpit?](/docs/why/)

To try it without installing anything, open the [playground](/play/).

```shell
npm install sandpit
```

Then make a sketch:

```js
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

### What happens

1. `new Sandpit('#app', '2d')` adds a canvas to `#app` and sizes it for the screen.
2. `settings()` makes the panel and returns the values. Change a slider, and the URL changes too.
3. `loop` runs every frame. `elapsed` is the time in milliseconds since the first frame.
4. `start()` starts the input listeners and the loop.

### TypeScript

Sandpit is written in TypeScript and ships its types. The context type follows the second argument, so `sandpit.context` is a `CanvasRenderingContext2D` for `'2d'` and a `WebGL2RenderingContext` for `'webgl2'`. Settings are typed from their definitions.

For a new project, [Vite](https://vite.dev/) is a fast way to start: `npm create vite@latest`, then `npm install sandpit`.

### Sticking with the script tag

For CodePen and friends, load the browser build. It adds a global `Sandpit`.

```html
<script src="https://unpkg.com/sandpit@1"></script>
<script>
  const sandpit = new Sandpit('body', Sandpit.CANVAS)
</script>
```

Browser support: current versions of Chrome, Edge, Firefox, and Safari.
