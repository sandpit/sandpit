## Cells around seeds

Each pixel belongs to its nearest seed, so the canvas splits into cells. The `restart` function places one home per seed with `sandpit.random(settings.seed)`. It tries 12 candidates per seed and keeps the one farthest from the others. This spreads the cells evenly. Homes are fractions of the canvas, so the `resize` hook keeps the same layout at a new size.

## Drift and push

The loop moves each seed around its home on `noise`, scaled by `drift`. A hovering pointer pushes near seeds away, which opens the cells under it like a lens. The loop sends all positions to the shader as one `seeds` uniform.

## The shader draws the borders

For every pixel, `main` finds the three nearest seeds. The `border` function gives the distance to the edge between two cells. A third seed is necessary because near a corner it can own the nearest edge. The `stroke` function turns that distance into a line in device pixels, so lines stay sharp at any pixel ratio.

## Try this

Press and drag to move a cell. A quick tap writes a new `seed` to the settings, and the URL keeps it. Change `detail` to `Rings` to see lines of equal distance spread from each seed.
