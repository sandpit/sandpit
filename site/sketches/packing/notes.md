## Circles that grow

Each circle has a position, a `radius`, and a `growing` flag. `restart` empties the list and makes a seeded `sandpit.random`, so a seed always gives the same packing. `change` restarts when `seed`, `gap`, `smallest`, or `largest` changes, because those settings change the layout.

## Finding space

Each frame, the loop tries 60 random points. `fits` checks that a circle of `smallest` radius stays inside the canvas and keeps `gap` from every other circle. A miss adds to `misses`. After 2000 misses in a row, the sketch stops looking, because the space is full.

## Growing until touch

Each growing circle adds `1.4 * step` to its radius. The `step` comes from `delta`, so growth has the same speed at 60Hz and 120Hz. When the next radius does not fit, or passes `largest`, the circle stops. `fits` skips the circle itself through `self`.

## Drawing and tapping

The loop fills the background and draws every circle each frame. `style` decides, when a circle starts, if it is filled or a ring with a dot. So a new `style` shows on new circles. Tap for a new seed to see it everywhere. Tap the canvas to run `touch`, which writes a new `settings.seed`. That calls `change`, restarts the sketch, and puts the seed in the URL.
