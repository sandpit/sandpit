---
title: Hooks
order: 2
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
