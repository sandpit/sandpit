---
title: Getting started
order: 0
---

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
