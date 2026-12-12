## A grid of springs

The `layout` function puts one dot at each point of a grid, `spacing` pixels apart. Each dot keeps a home, a position, and a velocity in typed arrays. The `resize` hook and a change to `spacing` call `layout` again, because the grid depends on the canvas size.

## Push and pull

Each frame, the pointer pushes dots inside `reach` away from it. The push is stronger near the pointer, because `(1 - distance / reach) ** 2` grows as the distance gets smaller. Then a spring pulls each dot home with `stiffness`, and `damping` removes speed so it settles. The `step` value scales the motion by `delta`, so it looks the same at 60Hz and 120Hz.

## Fewer fills

The loop sorts dots into `GROUPS` paths by how far they are from home. Each group gets one `Path2D` and one `fill` call, which is faster than one fill per dot. Groups far from home draw larger and brighter, from `hue` toward `hue + 60`.

## Try this

With no pointer on the canvas, a ghost pointer moves on sine waves. Set `damping` low and `push` high. The dots then swing past home and ripple for longer.
