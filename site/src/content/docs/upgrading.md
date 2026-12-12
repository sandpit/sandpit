---
title: Upgrading from 0.x
order: 10
---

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
