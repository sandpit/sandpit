---
title: Input
order: 5
---

Sandpit uses Pointer Events, so mouse, touch, and pen work the same way. Positions are in CSS pixels, relative to the canvas.

```js
sandpit.input.x, sandpit.input.y // the first pointer, or undefined
sandpit.input.pressed            // true while any pointer is down
sandpit.input.inFrame            // true while a mouse is over the canvas
sandpit.input.touches            // every pointer: { id, type, x, y, previousX, previousY, force, pressed }
```

`force` is the pressure from 0 to 1. Sandpit stops the browser from scrolling or zooming when people draw on the canvas, and the rest of the page still scrolls.

### Orientation

Device orientation is opt-in. iOS asks people for permission, so call `enableOrientation()` from a tap or click:

```js
button.addEventListener('click', async () => {
  if (await sandpit.enableOrientation()) {
    sandpit.orientation = ({ beta, gamma }) => { /* tilt things */ }
  }
})
```

The latest reading is also in `sandpit.input.orientation`.
