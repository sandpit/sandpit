import Sandpit, { lerp } from 'sandpit'
import { createProgram } from '../../gl'

// The shader is soft, so drawing at CSS pixels looks the same and costs far less
const sandpit = new Sandpit('#app', 'webgl2', { retina: false })
const settings = sandpit.settings({
  speed: { value: 0.5, min: 0, max: 2, step: 0.05 },
  scale: { value: 2.5, min: 0.5, max: 8, step: 0.1 },
  warp: { value: 4, min: 0, max: 8, step: 0.1 },
  palette: { value: ['Ink', 'Lava', 'Ocean', 'Acid'] },
}, { clear: false, record: true })

// Cosine palettes: color(t) = a + b * cos(2π(c * t + d)), after Inigo Quilez
type Rgb = readonly [number, number, number]
const PALETTES: Record<string, readonly [a: Rgb, b: Rgb, c: Rgb, d: Rgb]> = {
  Ink: [[0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [1, 1, 1], [0.0, 0.1, 0.2]],
  Lava: [[0.5, 0.3, 0.2], [0.5, 0.4, 0.3], [1, 1, 0.5], [0.0, 0.1, 0.2]],
  Ocean: [[0.2, 0.4, 0.5], [0.3, 0.4, 0.4], [1, 1, 1], [0.5, 0.55, 0.6]],
  Acid: [[0.6, 0.5, 0.5], [0.4, 0.5, 0.4], [2, 1, 1], [0.0, 0.25, 0.25]],
}

const gl = sandpit.context
const { program, uniform } = createProgram(gl, `#version 300 es
precision highp float;
uniform vec2 resolution;
uniform vec2 pointer;
uniform float time;
uniform float scale;
uniform float warp;
uniform vec3 a, b, c, d;
out vec4 color;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}

// Five layers of noise, each smaller and rotated
float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  mat2 turn = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) {
    value += amplitude * noise(p);
    p = turn * p;
    amplitude *= 0.5;
  }
  return value;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * resolution) / resolution.y;
  vec2 p = uv * scale;

  // Warp the space with noise, then warp it again with the result
  vec2 q = vec2(fbm(p + vec2(0.0, time * 0.1)), fbm(p + vec2(5.2, 1.3) - time * 0.07));
  vec2 r = vec2(
    fbm(p + warp * q + vec2(1.7, 9.2) + pointer + time * 0.15),
    fbm(p + warp * q + vec2(8.3, 2.8) - pointer - time * 0.12)
  );
  float f = fbm(p + warp * r);

  vec3 shade = a + b * cos(6.28318 * (c * (f + length(q) * 0.5 + time * 0.02) + d));
  shade *= 0.35 + 1.1 * f * f;
  shade = mix(shade, shade * vec3(1.2, 1.1, 1.0), smoothstep(0.6, 1.2, length(r)));
  shade *= 1.0 - 0.35 * dot(uv, uv);
  color = vec4(shade, 1.0);
}`)
gl.useProgram(program)

// Follow the pointer slowly, so the warp drifts instead of jumping
let pointerX = 0
let pointerY = 0

sandpit.loop = ({ elapsed, delta }) => {
  const { input, width, height } = sandpit
  if (input.x !== undefined && input.y !== undefined) {
    const amount = 1 - Math.exp(-delta / 600)
    pointerX = lerp(pointerX, (input.x / width - 0.5) * 2, amount)
    pointerY = lerp(pointerY, (0.5 - input.y / height) * 2, amount)
  }
  const palette = PALETTES[settings.palette]
  if (!palette) return
  gl.uniform2f(uniform('resolution'), gl.drawingBufferWidth, gl.drawingBufferHeight)
  gl.uniform2f(uniform('pointer'), pointerX, pointerY)
  gl.uniform1f(uniform('time'), (elapsed / 1000) * settings.speed)
  gl.uniform1f(uniform('scale'), settings.scale)
  gl.uniform1f(uniform('warp'), settings.warp)
  gl.uniform3f(uniform('a'), ...palette[0])
  gl.uniform3f(uniform('b'), ...palette[1])
  gl.uniform3f(uniform('c'), ...palette[2])
  gl.uniform3f(uniform('d'), ...palette[3])
  gl.drawArrays(gl.TRIANGLES, 0, 3)
}

sandpit.start()
