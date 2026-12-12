## A height field

Each frame, the loop samples `createNoise` on a grid with `cell` spacing. It moves the noise from -1..1 into 0..1 and stores it in `field`. The noise comes from a seeded `sandpit.random`, so a seed gives the same map. `change` makes new noise when `seed` changes. The grid is rebuilt from `width` and `height` each frame, so a resize needs no hook.

## Marching squares

For each of the `levels`, the loop checks the four corners of each cell against a `threshold`. The corners make a 4-bit `index` from 0 to 15. `CASES` lists which cell edges the contour line joins for each index. `cross` interpolates along an edge, so the line meets the true crossing point instead of the edge center.

## Drawing like a map

Each level goes into one `Path2D`, and the loop strokes it once. Higher levels are brighter, and their hue moves away from `hue`. Every fourth line is an index contour, thicker and brighter, as on a printed map.

## Raising a hill

While a pointer is down, `hill` grows toward 1, and it sinks back after release. The rate uses `delta`, so it is the same at any frame rate. The hill adds a Gaussian bump at the pointer, and the contours bend around it.
