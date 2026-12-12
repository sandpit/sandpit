## One tile, four turns

Each tile is the same shape, turned by a number of quarter turns. The `build` function picks a turn for every tile with `sandpit.random(settings.seed)`. The same seed always gives the same pattern, and the seed is in the URL.

`build` runs from `setup`, `resize`, and `reset`, so the grid always covers the canvas.

## Turning tiles

The `move` hook finds the tile under the pointer and adds one to its turn. The loop eases each tile's angle toward its turn, so a tile rotates instead of jumping. The ease uses `delta`, so it takes the same time at any frame rate.

A tap writes a new seed. That calls `change`, which calls `build` again.

## Drawing a tile

`drawTile` draws at the middle of the tile, after `translate` and `rotate`. So one drawing works for all four turns. `save` and `restore` put the canvas transform back for the next tile.

## Try this

Change `style` to `Triangles`. The same turns make a new pattern, because the pattern comes from the turns, not from the shape.
