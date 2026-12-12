---
title: Hooks
order: 3
---

Assign the hooks you need. Sandpit calls them for you.

```js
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

### When each hook runs

1. `new Sandpit()` makes and sizes the canvas, so `width` and `height` are ready before `start()`.
2. `start()` adds the input listeners, then calls `setup` once.
3. Each frame, Sandpit clears the canvas if `autoClear` is on, then calls `loop`. Frames stop while the sketch is paused or off screen.
4. When the canvas changes size, Sandpit sizes it again, which clears it, then calls `resize`. A move to a screen with a different pixel ratio counts too.
5. Pointer hooks run when the browser sends the event, between frames. Sandpit updates `input` before it calls them.
6. `change` runs after a setting changes, from the panel or from your code.

### Pointer events

`touch`, `move`, and `release` receive the browser's [`PointerEvent`](https://developer.mozilla.org/en-US/docs/Web/API/PointerEvent). Use `event.pointerId` to find the matching entry in `input.touches`, and `event.pointerType` to tell a mouse from a finger or a pen. Positions in `input` are relative to the canvas; positions on the event are relative to the window.

`move` also runs when a mouse moves over the canvas with no button down. Check `touch.pressed` when you need a drag.

### Frame time

When a tab is in the background, browsers stop the loop. The next `delta` can then be very large. Limit it when you use it for motion, so things do not jump:

```js
sandpit.loop = ({ delta }) => {
  const step = Math.min(delta, 50) / (1000 / 60) // 1 at 60Hz, 0.5 at 120Hz
  position.x += velocity.x * step
}
```
