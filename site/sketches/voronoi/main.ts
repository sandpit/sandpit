import Sandpit, { createNoise, lerp, type Noise, type Random } from 'sandpit'
import { createProgram } from '../../gl'

// The shader loops over a fixed array. 128 vec2 uniforms fit the WebGL2 minimum of 224 vectors.
const MAX = 128

const sandpit = new Sandpit('#app', 'webgl2')
const settings = sandpit.settings({
  count: { value: 60, min: 8, max: MAX, step: 1 },
  speed: { value: 0.5, min: 0, max: 2, step: 0.05 },
  drift: { value: 1, min: 0, max: 3, step: 0.05 },
  style: { value: ['Neon', 'Glass'] },
  palette: { value: ['Lagoon', 'Ember', 'Orchid', 'Glaze', 'Cathedral'] },
  edge: { value: 6, min: 0, max: 20, step: 0.5 },
  glow: { value: 0.6, min: 0, max: 1.5, step: 0.05 },
  seed: 'voronoi',
}, { clear: false })

// Cosine palettes: color(t) = a + b * cos(2π(c * t + d)), after Inigo Quilez
type Rgb = readonly [number, number, number]
const PALETTES: Record<string, readonly [a: Rgb, b: Rgb, c: Rgb, d: Rgb]> = {
  Cathedral: [[0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [1, 1, 1], [0.0, 0.33, 0.67]],
  Ember: [[0.5, 0.3, 0.2], [0.5, 0.4, 0.3], [1, 1, 0.5], [0.0, 0.1, 0.2]],
  Lagoon: [[0.2, 0.4, 0.5], [0.3, 0.4, 0.4], [1, 1, 1], [0.5, 0.55, 0.6]],
  Orchid: [[0.55, 0.4, 0.6], [0.45, 0.35, 0.4], [1, 1, 1], [0.0, 0.2, 0.15]],
  Glaze: [[0.78, 0.74, 0.68], [0.22, 0.22, 0.26], [1, 1, 1], [0.0, 0.15, 0.3]],
}

const gl = sandpit.context
const { program, uniform } = createProgram(gl, `#version 300 es
precision highp float;
#define MAX ${MAX}
uniform vec2 resolution;
uniform vec2 seeds[MAX];
uniform int count;
uniform int grabbed;
uniform int neon;
uniform float cell;
uniform float line;
uniform float glow;
uniform float time;
uniform float salt;
uniform vec3 a, b, c, d;
out vec4 color;

float hash(float n) {
  return fract(sin(n * 127.1 + salt * 311.7) * 43758.5453);
}

vec3 palette(float t) {
  return a + b * cos(6.28318 * (c * t + d));
}

// Distance from p to the border between seed s and seed o, positive on the side of s
float border(vec2 p, vec2 s, vec2 o, out vec2 normal) {
  vec2 gap = o - s;
  normal = gap / max(length(gap), 1e-6);
  return dot(0.5 * (s + o) - p, normal);
}

void main() {
  // Units where the canvas is 1 tall, with y up
  vec2 p = (gl_FragCoord.xy - 0.5 * resolution) / resolution.y;
  float pixel = 1.0 / resolution.y;

  // Keep the three nearest seeds. Near a corner, the third seed can own the closest border.
  float f1 = 1e9, f2 = 1e9, f3 = 1e9;
  vec2 s1 = vec2(0), s2 = vec2(0), s3 = vec2(0);
  int i1 = 0;
  for (int i = 0; i < MAX; i++) {
    if (i >= count) break;
    vec2 s = seeds[i];
    vec2 v = p - s;
    float dd = dot(v, v);
    if (dd < f1) {
      f3 = f2; s3 = s2;
      f2 = f1; s2 = s1;
      f1 = dd; s1 = s; i1 = i;
    } else if (dd < f2) {
      f3 = f2; s3 = s2;
      f2 = dd; s2 = s;
    } else if (dd < f3) {
      f3 = dd; s3 = s;
    }
  }
  vec2 n2, n3;
  float e2 = border(p, s1, s2, n2);
  float e3 = border(p, s1, s3, n3);
  float edge = min(e2, e3);
  vec2 n = e2 < e3 ? n2 : n3;
  float center = sqrt(f1) / cell;

  float t = hash(float(i1));
  vec3 base = palette(t + 0.04 * sin(time * 0.7 + t * 6.28318));
  float aa = pixel;
  float lead = 1.0 - smoothstep(line - aa, line + aa, edge);
  float beyond = max(edge - line, 0.0);
  vec3 shade;

  if (neon == 1) {
    // Dark cells that light up along their borders, each side in its own color
    shade = base * 0.05 * max(1.2 - 0.5 * center, 0.3);
    float halo = exp(-beyond / (cell * (0.03 + 0.12 * glow)));
    shade += base * halo * (0.4 + glow);
    float core = 1.0 - smoothstep(line * 0.5 - aa, line * 0.5 + aa, edge);
    shade = mix(shade, mix(base, vec3(1.0), 0.6), core);
  } else {
    // Light the glass as a bevel that rises from the lead toward the middle of the cell.
    // The slope comes from the border distance, so there is no seam at the edges.
    float bevel = 0.22 * cell;
    float k = clamp(beyond / bevel, 0.0, 1.0);
    float slope = 6.0 * k * (1.0 - k) / bevel;
    vec3 normal = normalize(vec3(n * slope * bevel * 0.8, 1.0));
    vec3 light = normalize(vec3(-0.45, 0.55, 0.75));
    float diffuse = max(dot(normal, light), 0.0);
    float specular = pow(max(dot(normal, normalize(light + vec3(0, 0, 1))), 0.0), 48.0);

    // Light seems to pass through the middle of each pane
    float body = 0.75 + 0.45 * exp(-center * center * 1.5);
    shade = base * (0.25 + 0.85 * diffuse) * body;
    shade += specular * 0.55;
    shade += base * glow * 0.6 * exp(-beyond / (0.06 * cell));
    shade = mix(shade, vec3(0.025, 0.022, 0.03), lead);
  }

  if (i1 == grabbed) shade *= 1.2;
  shade *= 1.0 - 0.3 * dot(p, p);
  color = vec4(clamp(shade, 0.0, 1.0), 1.0);
}`)
gl.useProgram(program)

// Homes are fractions of the canvas, so they keep their layout as the canvas changes size.
// Each seed drifts around its home on noise, and a hovering pointer pushes it aside.
const homes = new Float32Array(MAX * 2)
const pushes = new Float32Array(MAX * 2)
const positions = new Float32Array(MAX * 2)

let random: Random
let noise: Noise
let salt = 0
let time = 0
let grabbed = -1
let tap: { x: number, y: number, at: number, moved: boolean } | undefined

function aspect (): number {
  return sandpit.width / Math.max(sandpit.height, 1)
}

function restart (): void {
  random = sandpit.random(settings.seed)
  noise = createNoise(random)
  salt = random() * 10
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

    // Push nearby seeds away from a hovering mouse, like a lens through the glass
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
  gl.uniform1i(uniform('neon'), settings.style === 'Neon' ? 1 : 0)
  gl.uniform1f(uniform('cell'), cell)
  gl.uniform1f(uniform('line'), (settings.edge / 200) * cell)
  gl.uniform1f(uniform('glow'), settings.glow)
  gl.uniform1f(uniform('time'), time)
  gl.uniform1f(uniform('salt'), salt)
  gl.uniform3f(uniform('a'), ...palette[0])
  gl.uniform3f(uniform('b'), ...palette[1])
  gl.uniform3f(uniform('c'), ...palette[2])
  gl.uniform3f(uniform('d'), ...palette[3])
  gl.drawArrays(gl.TRIANGLES, 0, 3)
}

sandpit.start()
