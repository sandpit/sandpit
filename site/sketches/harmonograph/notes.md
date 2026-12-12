## Two pendulums on each axis

A harmonograph is a drawing machine. Pendulums move a pen across the paper. Here, two pendulums move the pen left and right, and two move it up and down.

Each pendulum has a `frequency`, a `phase`, and an `amplitude`. Frequencies near whole numbers, such as 2 and 3, make closed figures. `detune` moves them a little away from whole numbers, so the figure turns slowly.

## Decay

`position` adds the two swings on each axis, then multiplies by `Math.exp(-settings.damping * t)`. The figure gets smaller over time, like a real pendulum that loses energy. When it is very small, `nextFigure` starts a new one.

## Drawing without clearing

The loop never clears the canvas. Each frame adds a short piece of line from the last point. Many small steps per frame keep the curve smooth.

The random function starts from the seed, so the figures come in the same order for the same seed. A resize clears the canvas, so the `resize` hook starts a new figure.

## Try this

Set `detune` to 0. The figure stops turning, and the lines draw over each other.
