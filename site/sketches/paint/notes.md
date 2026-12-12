## A kaleidoscope brush

The `stroke` function draws one line segment `symmetry` times around the center. It rotates the context by `TWO_PI / settings.symmetry` before each copy. With `mirror` on, it also draws each copy flipped, like a kaleidoscope. The `palette` setting gives a hue number, not a color.

## One segment per move

The `move` hook finds the pointer in `sandpit.input.touches` that sent the event. It draws from `previousX` and `previousY` to the current point. Each finger has its own `id`, so each one gets its own hue. With `pressure` on, `force` sets the line width. A pen pushed harder draws a thicker line.

## The ghost brush

After 3 seconds with no drawing, the loop moves a ghost brush on `noise`. The noise comes from a fixed seed, `sandpit.random('paint')`. It draws for `GHOST_DRAW` milliseconds, fades the page over `GHOST_FADE`, and starts again.

## Try this

Sandpit does not clear the canvas each frame by default, so lines stay. The `resize` hook paints a new page, because a change in size clears the canvas. Set `symmetry` to 1 to see the brush without copies.
