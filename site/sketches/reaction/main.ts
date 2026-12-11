import Sandpit from 'sandpit'
import { createProgram, hexToRgb } from '../../gl'

const sandpit = new Sandpit('#app', 'webgl2', { retina: false })
/**
 * Feed and kill rates, where small changes give very different patterns. Each preset
 * also picks the steps and brush that suit it. Smear runs one step per frame, so a
 * stroke fades slowly instead of growing into cells.
 */
const PATTERNS = {
  Coral: { feed: 0.0545, kill: 0.062, steps: 12, brush: 14 },
  Mitosis: { feed: 0.0367, kill: 0.0649, steps: 16, brush: 10 },
  Worms: { feed: 0.078, kill: 0.061, steps: 12, brush: 14 },
  Maze: { feed: 0.029, kill: 0.057, steps: 12, brush: 14 },
  Smear: { feed: 0.0367, kill: 0.0649, steps: 1, brush: 54 },
}
type PatternName = keyof typeof PATTERNS
const PATTERN_NAMES: readonly PatternName[] = ['Coral', 'Mitosis', 'Worms', 'Maze', 'Smear']

const settings = sandpit.settings({
  pattern: { value: PATTERN_NAMES },
  steps: { value: 12, min: 1, max: 30, step: 1 },
  brush: { value: 14, min: 2, max: 60, step: 1 },
  detail: { value: { Fine: 1, Medium: 2, Coarse: 3 } },
  tint: { value: '#ffc46b', color: true },
  background: { value: '#0b1020', color: true },
  seed: 'reaction',
}, { record: true })

const gl = sandpit.context
// The simulation draws into 32-bit float textures. 16-bit floats round away the small
// changes that Mitosis depends on, and its cells fade out instead of dividing.
if (!gl.getExtension('EXT_color_buffer_float')) {
  throw new Error('This sketch needs EXT_color_buffer_float, which this browser does not support.')
}
// Smooth scaling of 32-bit textures is optional. Without it, the coarse detail levels look blocky.
const filter = gl.getExtension('OES_texture_float_linear') ? gl.LINEAR : gl.NEAREST

// One step of the Gray–Scott model. Red is chemical A, green is chemical B.
const simulate = createProgram(gl, `#version 300 es
precision highp float;
uniform sampler2D state;
uniform vec2 texel;
uniform float feed;
uniform float kill;
uniform vec2 brushFrom;
uniform vec2 brushTo;
uniform float brush;
out vec4 color;

vec2 at(vec2 offset) {
  return texture(state, (gl_FragCoord.xy + offset) * texel).rg;
}

float segmentDistance(vec2 p, vec2 from, vec2 to) {
  vec2 line = to - from;
  float t = clamp(dot(p - from, line) / max(dot(line, line), 1e-4), 0.0, 1.0);
  return distance(p, from + line * t);
}

void main() {
  vec2 here = at(vec2(0));
  vec2 laplacian = -here
    + 0.2 * (at(vec2(1, 0)) + at(vec2(-1, 0)) + at(vec2(0, 1)) + at(vec2(0, -1)))
    + 0.05 * (at(vec2(1, 1)) + at(vec2(-1, 1)) + at(vec2(1, -1)) + at(vec2(-1, -1)));
  float a = here.r;
  float b = here.g;
  float reaction = a * b * b;
  a += laplacian.r - reaction + feed * (1.0 - a);
  b += 0.5 * laplacian.g + reaction - (kill + feed) * b;
  if (brush > 0.0 && segmentDistance(gl_FragCoord.xy, brushFrom, brushTo) < brush) b = 0.9;
  color = vec4(clamp(a, 0.0, 1.0), clamp(b, 0.0, 1.0), 0.0, 1.0);
}`)

// Colors chemical B, and lights it as if it were raised from the surface
const render = createProgram(gl, `#version 300 es
precision highp float;
uniform sampler2D state;
uniform vec2 resolution;
uniform vec2 texel;
uniform vec3 tint;
uniform vec3 background;
out vec4 color;

float b(vec2 uv) { return texture(state, uv).g; }

void main() {
  vec2 uv = gl_FragCoord.xy / resolution;
  float value = smoothstep(0.08, 0.32, b(uv));
  vec2 slope = vec2(b(uv + vec2(texel.x, 0)) - b(uv - vec2(texel.x, 0)), b(uv + vec2(0, texel.y)) - b(uv - vec2(0, texel.y)));
  vec3 normal = normalize(vec3(-slope * 6.0, 1.0));
  float light = dot(normal, normalize(vec3(-0.4, 0.5, 1.0)));
  float shine = pow(max(dot(reflect(-normalize(vec3(-0.4, 0.5, 1.0)), normal), vec3(0, 0, 1)), 0.0), 24.0);
  vec3 shade = mix(background, tint * (0.55 + 0.55 * light), value) + shine * value * 0.35;
  color = vec4(shade, 1.0);
}`)

interface Buffer { texture: WebGLTexture, framebuffer: WebGLFramebuffer }
let buffers: [Buffer, Buffer] | undefined
let size = { width: 1, height: 1 }

function createBuffer (data: Float32Array): Buffer {
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, size.width, size.height, 0, gl.RGBA, gl.FLOAT, data)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
  const framebuffer = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
  return { texture, framebuffer }
}

// Fill the dish with chemical A, and drop in a few seeded spots of B
function restart (): void {
  for (const buffer of buffers ?? []) {
    gl.deleteTexture(buffer.texture)
    gl.deleteFramebuffer(buffer.framebuffer)
  }
  size = {
    width: Math.max(1, Math.floor(sandpit.width / settings.detail)),
    height: Math.max(1, Math.floor(sandpit.height / settings.detail)),
  }
  const data = new Float32Array(size.width * size.height * 4)
  for (let index = 0; index < data.length; index += 4) data[index] = 1
  const random = sandpit.random(settings.seed)
  const spots = Math.round((size.width * size.height) / 6000) + 4
  for (let spot = 0; spot < spots; spot++) {
    const centerX = Math.floor(random() * size.width)
    const centerY = Math.floor(random() * size.height)
    const radius = 2 + Math.floor(random() * 5)
    for (let y = -radius; y <= radius; y++) {
      for (let x = -radius; x <= radius; x++) {
        const column = (centerX + x + size.width) % size.width
        const row = (centerY + y + size.height) % size.height
        data[(row * size.width + column) * 4 + 1] = 1
      }
    }
  }
  buffers = [createBuffer(data), createBuffer(data)]
}

sandpit.setup = restart
sandpit.resize = restart
sandpit.reset = restart
sandpit.change = (name) => {
  if (name === 'seed' || name === 'detail') restart()
  // Picking a pattern writes its steps and brush, which also updates the panel and the URL
  if (name === 'pattern') {
    const { steps, brush } = PATTERNS[settings.pattern]
    settings.steps = steps
    settings.brush = brush
  }
}

const vertexArray = gl.createVertexArray()
let previous: [number, number] | undefined

sandpit.loop = () => {
  if (!buffers) return
  const { input, height } = sandpit
  const { feed, kill } = PATTERNS[settings.pattern]

  // The brush draws a line from the last pointer position, so fast strokes have no gaps
  let brush = 0
  let brushTo: [number, number] = [0, 0]
  if (input.pressed && input.x !== undefined && input.y !== undefined) {
    brushTo = [input.x / settings.detail, (height - input.y) / settings.detail]
    brush = settings.brush / settings.detail
  }
  const brushFrom = previous ?? brushTo
  previous = brush > 0 ? brushTo : undefined

  gl.bindVertexArray(vertexArray)
  gl.useProgram(simulate.program)
  gl.viewport(0, 0, size.width, size.height)
  gl.uniform2f(simulate.uniform('texel'), 1 / size.width, 1 / size.height)
  gl.uniform1f(simulate.uniform('feed'), feed)
  gl.uniform1f(simulate.uniform('kill'), kill)
  gl.uniform2f(simulate.uniform('brushFrom'), ...brushFrom)
  gl.uniform2f(simulate.uniform('brushTo'), ...brushTo)
  // Ping-pong: read one texture and write the other, then swap
  let [source, target] = buffers
  for (let step = 0; step < settings.steps; step++) {
    gl.uniform1f(simulate.uniform('brush'), step === 0 ? brush : 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer)
    gl.bindTexture(gl.TEXTURE_2D, source.texture)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    ;[source, target] = [target, source]
  }
  buffers = [source, target]

  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
  gl.useProgram(render.program)
  gl.bindTexture(gl.TEXTURE_2D, source.texture)
  gl.uniform2f(render.uniform('resolution'), gl.drawingBufferWidth, gl.drawingBufferHeight)
  gl.uniform2f(render.uniform('texel'), 1 / size.width, 1 / size.height)
  gl.uniform3f(render.uniform('tint'), ...hexToRgb(settings.tint))
  gl.uniform3f(render.uniform('background'), ...hexToRgb(settings.background))
  gl.drawArrays(gl.TRIANGLES, 0, 3)
}

sandpit.start()
