## WebGL1, no helpers

This sketch uses `'webgl'` and sets up everything itself. `compile` compiles each shader. One triangle that covers the screen goes into a buffer, because WebGL1 has no `gl_VertexID`. The fragment shader then runs once for each pixel.

`retina: false` draws at CSS pixels. The edges are soft, so it looks the same and costs less.

## The field

Each ball adds `radius² / distance²` to a field. Near a ball the field is large, and far away it is small. Where two balls are close, their fields add up, so the shapes melt together. A pixel is white where the field is above 1.

`edge` picks how the shader shades the field: a sharp edge, a soft glow, or contour lines.

## From canvas to shader

Ball positions are CSS pixels from the top left. `gl_FragCoord` counts buffer pixels from the bottom left. So the loop multiplies by `ratio` and flips `y` before `uniform3fv` sends the balls.

## Size

`size` is for an 800 pixel canvas. The loop scales it with the canvas, so a small preview shows the same picture.
