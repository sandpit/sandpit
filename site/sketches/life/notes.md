## The board

The board is a grid of cells, each alive (1) or dead (0), in a `Uint8Array`. `seed` fills it from `sandpit.random(settings.seed)`, so `density` sets how many cells start alive.

## The rules

`generation` counts the eight neighbors of each cell. The board wraps at the edges, so every cell has eight. A live cell with two or three neighbors stays alive. A dead cell with three neighbors comes to life. The new board goes into `next`, then the two boards swap.

The loop runs generations at `rate` per second, from the time in `delta`, not one per frame.

## Drawing with the pointer

The `move` hook draws cells along the line from `previousX`, `previousY` to the pointer. Those are the pointer's position at the last event, so fast strokes have no gaps.

## The trail

`glow` remembers each cell. It fades after a cell dies, so the board shows where life was. Cells go into four shades, one `Path2D` each, so a frame needs only four fills.
