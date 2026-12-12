---
title: WebGL
order: 7
---

Use `'webgl'` or `'webgl2'`, and `sandpit.context` is the WebGL context. Sandpit sizes the drawing buffer for the pixel ratio and sets the viewport when the canvas changes size. The shaders, buffers, and uniforms are your code, so every WebGL tutorial applies.

This sketch draws one triangle that covers the screen, and a fragment shader colors each pixel:

```js
import Sandpit from 'sandpit'

const sandpit = new Sandpit('#app', 'webgl2')
const gl = sandpit.context

function compile (type, source) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader))
  return shader
}

const program = gl.createProgram()
gl.attachShader(program, compile(gl.VERTEX_SHADER, `#version 300 es
void main() {
  vec2 position = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(position * 2.0 - 1.0, 0.0, 1.0);
}`))
gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;
uniform vec2 resolution;
uniform float time;
out vec4 color;
void main() {
  vec2 uv = gl_FragCoord.xy / resolution;
  color = vec4(0.5 + 0.5 * cos(time + uv.xyx * 3.0 + vec3(0, 2, 4)), 1.0);
}`))
gl.linkProgram(program)
gl.useProgram(program)

const resolution = gl.getUniformLocation(program, 'resolution')
const time = gl.getUniformLocation(program, 'time')

sandpit.loop = ({ elapsed }) => {
  gl.uniform2f(resolution, gl.drawingBufferWidth, gl.drawingBufferHeight)
  gl.uniform1f(time, elapsed / 1000)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
}

sandpit.start()
```

Some details:

- **Pixels.** `gl_FragCoord` counts drawing-buffer pixels from the bottom left. `sandpit.input` counts CSS pixels from the top left. Multiply by `gl.drawingBufferWidth / sandpit.width`, and flip `y`, to pass the pointer to a shader.
- **Speed.** A full-screen shader runs once for each pixel. With `retina: false`, Sandpit draws at CSS pixels, which is up to four times fewer pixels on a phone. Soft shaders look the same.
- **WebGL1.** WebGL1 has no `gl_VertexID`, so put the triangle in a buffer. [Metaballs](/sketches/metaballs/) shows this.
- **Saving.** `save()` and `record()` copy each frame right after `loop` draws it, so you do not need `preserveDrawingBuffer`.
- **Clearing.** `clear()` clears the color and depth buffers. `fill()` is for 2D only.

See [Domain warp](/sketches/warp/), [Reaction–diffusion](/sketches/reaction/), [Voronoi](/sketches/voronoi/), and [Metaballs](/sketches/metaballs/).
