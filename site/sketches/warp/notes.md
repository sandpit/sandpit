## One shader, full screen

This sketch draws one triangle that covers the canvas. `createProgram` from `site/gl.ts` links the fragment shader with that triangle. All the work happens per pixel in the shader. The sketch uses `retina: false`, because the image is soft and CSS pixels cost much less.

## Noise that warps noise

`fbm` adds five layers of value noise. Each layer is smaller, rotated, and half as strong. `main` makes `q` from `fbm`, then makes `r` from space moved by `warp * q`. The final value `f` comes from space moved by `warp * r`. This domain warping gives the folded, smoky shapes. Set `warp` to 0 to see the plain noise.

## Color from cosines

Each entry in `PALETTES` holds four colors `a`, `b`, `c`, and `d`. The shader makes a color with `a + b * cos(2π(c * t + d))`. Four numbers per channel give a full gradient, so a new palette is one line. The shader then darkens low `f` values and the corners of the canvas.

## Drifting with the pointer

The loop moves `pointerX` and `pointerY` toward the pointer with `lerp`. The amount uses `Math.exp(-delta / 600)`, so the drift has the same speed at any frame rate. The pointer offsets the second warp, so the shapes move slowly instead of jumping.
