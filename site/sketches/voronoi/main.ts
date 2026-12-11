import Sandpit, { createNoise, lerp, type Noise, type Random } from 'sandpit'
import { createProgram, hexToRgb } from '../../gl'

// The shader loops over a fixed array. 128 vec2 uniforms fit the WebGL2 minimum of 224 vectors.
const MAX = 128

const sandpit = new Sandpit('#app', 'webgl2')
const settings = sandpit.settings({
  count: { value: 60, min: 8, max: MAX, step: 1 },
  speed: { value: 0.5, min: 0, max: 2, step: 0.05 },
  drift: { value: 1, min: 0, max: 3, step: 0.05 },
  palette: { value: ['Graphite', 'Ember', 'Blueprint'] },
  detail: { value: ['Grid', 'Rings', 'Plain'] }, // the first item is the default
  weight: { value: 1, min: 0.5, max: 3, step: 0.25 },
  seed: 'voronoi',
}, { clear: false, record: true })

// Ink on ground. The accent marks the seeds and the cell you hold.
const PALETTES: Record<string, { ground: string, ink: string, accent: string }> = {
  Graphite: { ground: '#0f0f10', ink: '#e9e5dc', accent: '#ffffff' },
  Ember: { ground: '#15110f', ink: '#efe5d8', accent: '#ff7a59' },
  Blueprint: { ground: '#0a1830', ink: '#a9c6e8', accent: '#ffffff' },
}
// The order the shader numbers them in, which differs from the setting's order
const DETAILS = ['Rings', 'Grid', 'Plain']

const gl = sandpit.context
const { program, uniform } = createProgram(gl, `#version 300 es
precision highp float;
#define MAX ${MAX}
uniform vec2 resolution;
uniform vec2 seeds[MAX];
uniform int count;
uniform int grabbed;
uniform int detail;
uniform float cell;
uniform float scale;
uniform float weight;
uniform float time;
uniform vec3 ground, ink, accent;
out vec4 color;

// Distance from p to the border between seed s and seed o, positive on the side of s
float border(vec2 p, vec2 s, vec2 o) {
  vec2 gap = o - s;
  return dot(0.5 * (s + o) - p, gap / max(length(gap), 1e-6));
}

// How much a line of width w covers a pixel at distance d, both in device pixels.
// A line thinner than one device pixel fades instead of breaking up.
float stroke(float d, float w) {
  return clamp(0.5 * max(w, 1.0) + 0.5 - d, 0.0, 1.0) * min(w, 1.0);
}

float segment(vec2 q, vec2 from, vec2 to) {
  vec2 along = to - from;
  float h = clamp(dot(q - from, along) / dot(along, along), 0.0, 1.0);
  return length(q - from - along * h);
}

void main() {
  // Units where the canvas is 1 tall, with y up
  vec2 p = (gl_FragCoord.xy - 0.5 * resolution) / resolution.y;
  float pixel = 1.0 / resolution.y;

  // Keep the three nearest seeds. Near a corner, the third seed can own the closest border.
  float f1 = 1e9, f2 = 1e9, f3 = 1e9;
  vec2 s1 = vec2(0), s2 = vec2(0), s3 = vec2(0);
  int i1 = -2, i2 = -2, i3 = -2;
  for (int i = 0; i < MAX; i++) {
    if (i >= count) break;
    vec2 s = seeds[i];
    vec2 v = p - s;
    float dd = dot(v, v);
    if (dd < f1) {
      f3 = f2; s3 = s2; i3 = i2;
      f2 = f1; s2 = s1; i2 = i1;
      f1 = dd; s1 = s; i1 = i;
    } else if (dd < f2) {
      f3 = f2; s3 = s2; i3 = i2;
      f2 = dd; s2 = s; i2 = i;
    } else if (dd < f3) {
      f3 = dd; s3 = s; i3 = i;
    }
  }
  float e2 = border(p, s1, s2);
  float e3 = border(p, s1, s3);
  int neighbor = e2 < e3 ? i2 : i3;
  bool held = i1 == grabbed || neighbor == grabbed;

  // Measure in device pixels from here on, so lines stay crisp at any pixel ratio
  float edge = min(e2, e3) / pixel;
  vec2 q = (p - s1) / pixel;
  float r = length(q);
  float w = weight * scale;

  vec3 shade = ground * (1.0 - 0.3 * dot(p, p));
  if (i1 == grabbed) shade = mix(shade, accent, 0.05);

  if (detail == 0) {
    // Faint rings of equal distance that spread slowly from each seed.
    // They fade near the border and the seed mark, so the main lines stay clear.
    float spacing = 0.18 * cell / pixel;
    float d = abs(fract(r / spacing - time * 0.3 + 0.5) - 0.5) * spacing;
    float fade = smoothstep(w + 2.0 * scale, w + 10.0 * scale, edge) * smoothstep(9.0 * scale, 16.0 * scale, r);
    shade = mix(shade, held ? accent : ink, stroke(d, max(0.75 * w, 1.0)) * 0.14 * fade);
  } else if (detail == 1) {
    // A dotted grid, fixed to the page like drafting paper
    float spacing = 16.0 * scale;
    vec2 g = mod(gl_FragCoord.xy - 0.5 * resolution + 0.5 * spacing, spacing) - 0.5 * spacing;
    shade = mix(shade, ink, clamp(0.75 * scale + 0.5 - length(g), 0.0, 1.0) * 0.2);
  }

  shade = mix(shade, held ? accent : ink, stroke(edge, w) * 0.85);

  // A small registration mark at each seed: a dot inside a broken crosshair
  float gap = 2.5 * scale;
  float arm = 6.0 * scale;
  float crosshair = min(
    min(segment(q, vec2(gap, 0), vec2(arm, 0)), segment(q, vec2(-gap, 0), vec2(-arm, 0))),
    min(segment(q, vec2(0, gap), vec2(0, arm)), segment(q, vec2(0, -gap), vec2(0, -arm)))
  );
  float mark = max(stroke(crosshair, w), clamp(1.1 * scale + 0.5 - r, 0.0, 1.0));
  if (i1 == grabbed) mark = max(mark, stroke(abs(r - 11.0 * scale), w));
  shade = mix(shade, accent, mark);

  color = vec4(shade, 1.0);
}`)
gl.useProgram(program)

// Homes are fractions of the canvas, so they keep their layout as the canvas changes size.
// Each seed drifts around its home on noise, and a hovering pointer pushes it aside.
const homes = new Float32Array(MAX * 2)
const pushes = new Float32Array(MAX * 2)
const positions = new Float32Array(MAX * 2)

let random: Random
let noise: Noise
let time = 0
let grabbed = -1
let tap: { x: number, y: number, at: number, moved: boolean } | undefined

function aspect (): number {
  return sandpit.width / Math.max(sandpit.height, 1)
}

function restart (): void {
  random = sandpit.random(settings.seed)
  noise = createNoise(random)
  pushes.fill(0)
  grabbed = -1

  // Best-candidate sampling spreads the seeds evenly, without the clumps of pure random.
  // Homes reach a little past the edges, so the border cells do not look cut off.
  const ratio = aspect()
  for (let i = 0; i < settings.count; i++) {
    let bestX = 0
    let bestY = 0
    let bestDistance = -1
    for (let candidate = 0; candidate < 12; candidate++) {
      const x = -0.04 + random() * 1.08
      const y = -0.04 + random() * 1.08
      let nearest = Infinity
      for (let j = 0; j < i; j++) {
        const dx = (x - (homes[j * 2] ?? 0)) * ratio
        const dy = y - (homes[j * 2 + 1] ?? 0)
        nearest = Math.min(nearest, dx * dx + dy * dy)
      }
      if (nearest > bestDistance) {
        bestDistance = nearest
        bestX = x
        bestY = y
      }
    }
    homes[i * 2] = bestX
    homes[i * 2 + 1] = bestY
  }
}

// The pointer in shader units: the canvas is 1 tall, the middle is 0, and y is up
function pointer (): [number, number] | undefined {
  const { input, width, height } = sandpit
  if (input.x === undefined || input.y === undefined) return undefined
  return [(input.x - width / 2) / height, (height / 2 - input.y) / height]
}

sandpit.setup = restart
sandpit.resize = restart
sandpit.reset = restart
sandpit.change = (name) => {
  if (name === 'seed' || name === 'count') restart()
}

// Press to pick up the nearest cell and drag it. A quick tap without a drag writes a new seed.
sandpit.touch = () => {
  const at = pointer()
  if (!at) return
  let best = Infinity
  for (let i = 0; i < settings.count; i++) {
    const distance = Math.hypot((positions[i * 2] ?? 0) - at[0], (positions[i * 2 + 1] ?? 0) - at[1])
    if (distance < best) {
      best = distance
      grabbed = i
    }
  }
  tap = { x: sandpit.input.x ?? 0, y: sandpit.input.y ?? 0, at: performance.now(), moved: false }
}

sandpit.move = () => {
  if (!tap || sandpit.input.x === undefined || sandpit.input.y === undefined) return
  if (Math.hypot(sandpit.input.x - tap.x, sandpit.input.y - tap.y) > 6) tap.moved = true
}

sandpit.release = () => {
  grabbed = -1
  if (tap && !tap.moved && performance.now() - tap.at < 250) {
    settings.seed = Math.random().toString(36).slice(2, 8)
  }
  tap = undefined
}

sandpit.loop = ({ delta }) => {
  const palette = PALETTES[settings.palette]
  if (!palette) return
  const { input } = sandpit
  const ratio = aspect()
  const count = settings.count
  const cell = Math.sqrt(ratio / count)
  const reach = settings.drift * cell * 0.6
  time += (delta / 1000) * settings.speed

  const at = pointer()
  const hovering = at !== undefined && input.inFrame && !input.pressed
  const follow = 1 - Math.exp(-delta / 60)
  const ease = 1 - Math.exp(-delta / 180)

  for (let i = 0; i < count; i++) {
    const driftX = noise(i * 1.7, 0.3, time * 0.6) * reach
    const driftY = noise(i * 1.7, 9.1, time * 0.6) * reach

    // Move the home, so the cell stays where it is dropped and keeps drifting from there
    if (i === grabbed && at && input.pressed) {
      homes[i * 2] = lerp(homes[i * 2] ?? 0, (at[0] - driftX) / ratio + 0.5, follow)
      homes[i * 2 + 1] = lerp(homes[i * 2 + 1] ?? 0, at[1] - driftY + 0.5, follow)
    }

    const x = ((homes[i * 2] ?? 0) - 0.5) * ratio + driftX
    const y = (homes[i * 2 + 1] ?? 0) - 0.5 + driftY

    // Push nearby seeds away from a hovering mouse, like a lens over the drawing
    let targetX = 0
    let targetY = 0
    if (hovering) {
      const dx = x - at[0]
      const dy = y - at[1]
      const distance = Math.hypot(dx, dy)
      const radius = cell * 1.8
      if (distance < radius && distance > 1e-6) {
        const strength = (1 - distance / radius) ** 2 * cell * 0.9
        targetX = (dx / distance) * strength
        targetY = (dy / distance) * strength
      }
    }
    pushes[i * 2] = lerp(pushes[i * 2] ?? 0, targetX, ease)
    pushes[i * 2 + 1] = lerp(pushes[i * 2 + 1] ?? 0, targetY, ease)

    positions[i * 2] = x + (pushes[i * 2] ?? 0)
    positions[i * 2 + 1] = y + (pushes[i * 2 + 1] ?? 0)
  }

  gl.uniform2f(uniform('resolution'), gl.drawingBufferWidth, gl.drawingBufferHeight)
  gl.uniform2fv(uniform('seeds'), positions)
  gl.uniform1i(uniform('count'), count)
  gl.uniform1i(uniform('grabbed'), grabbed)
  gl.uniform1i(uniform('detail'), DETAILS.indexOf(settings.detail))
  gl.uniform1f(uniform('cell'), cell)
  gl.uniform1f(uniform('scale'), gl.drawingBufferHeight / Math.max(sandpit.height, 1))
  gl.uniform1f(uniform('weight'), settings.weight)
  gl.uniform1f(uniform('time'), time)
  gl.uniform3f(uniform('ground'), ...hexToRgb(palette.ground))
  gl.uniform3f(uniform('ink'), ...hexToRgb(palette.ink))
  gl.uniform3f(uniform('accent'), ...hexToRgb(palette.accent))
  gl.drawArrays(gl.TRIANGLES, 0, 3)
}

sandpit.start()
