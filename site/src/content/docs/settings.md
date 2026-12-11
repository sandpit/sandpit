---
title: Settings
order: 1
---

`sandpit.settings()` makes a settings panel (with [Tweakpane](https://tweakpane.github.io/docs/)) and returns a live object of the values. Define each value once, then read it, and write it, from the same place.

```js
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
