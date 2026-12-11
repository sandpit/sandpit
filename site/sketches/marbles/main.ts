import Sandpit, { clamp, randomBetween, type Random } from 'sandpit'
import { createProgram, hexToRgb } from '../../gl'

// The shader loops over every marble for each pixel, so the count has a fixed ceiling
const MAX = 128

const sandpit = new Sandpit('#app', 'webgl2')
const settings = sandpit.settings({
  count: { value: 30, min: 1, max: MAX, step: 1 },
  size: { value: 26, min: 8, max: 70, step: 1 },
  bounce: { value: 0.55, min: 0, max: 0.95, step: 0.05 },
  refraction: { value: 1, min: 0, max: 2, step: 0.05 },
  palette: { value: ['Glass', 'Candy', 'Mono'] },
  seed: 'marbles',
}, { clear: false, record: true })

// Four colors each. They light the floor and tint the glass.
const PALETTES = {
  Glass: ['#2f7bff', '#19c6c1', '#8a5cff', '#ff7ab6'],
  Candy: ['#ff4f7b', '#ffb13b', '#c44dff', '#3be0a0'],
  Mono: ['#d8dbe2', '#6f7480', '#aeb3bd', '#3c404a'],
}

const gl = sandpit.context
const { program, uniform } = createProgram(gl, `#version 300 es
precision highp float;
#define MAX ${MAX}
uniform vec2 resolution;
uniform float ratio;
uniform float time;
uniform float refraction;
uniform int count;
// x and y in CSS pixels from the top left, the radius, and the palette index
uniform vec4 marbles[MAX];
uniform vec3 palette[4];
out vec4 color;

// All positions are CSS pixels with y down, so the light comes from the top left
const vec3 LIGHT = normalize(vec3(-0.5, -0.7, 0.8));

// The floor: colored light that drifts, under a fine grid. The grid shows the bend of the glass.
vec3 floorColor(vec2 p) {
  vec2 size = resolution / ratio;
  float scale = min(size.x, size.y);
  vec3 shade = mix(vec3(0.045, 0.05, 0.065), vec3(0.085, 0.09, 0.115), p.y / size.y);
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 center = size * (0.5 + 0.4 * vec2(
      sin(time * 0.13 * (1.0 + fi * 0.31) + fi * 1.7),
      cos(time * 0.11 * (1.0 + fi * 0.23) + fi * 2.3)
    ));
    float d = length(p - center) / (scale * 0.55);
    shade += palette[i] * exp(-d * d * 2.2) * 0.5;
  }
  // Distance in CSS pixels to the nearest grid line on each axis
  vec2 cell = abs(fract(p / 24.0 + 0.5) - 0.5) * 24.0;
  float line = 1.0 - smoothstep(0.0, 1.0, min(cell.x, cell.y));
  float dots = 1.0 - smoothstep(1.0, 2.0, length(cell));
  return shade * (1.0 + line * 0.6) + line * 0.025 + dots * 0.16;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y) / ratio;
  float pixel = 1.0 / ratio;
  vec3 shade = floorColor(p);

  // Shadows and caustics fall away from the light. Also find the marble on top of this pixel.
  vec2 away = -LIGHT.xy / LIGHT.z * 0.55;
  float shadow = 1.0;
  vec3 caustic = vec3(0.0);
  int hit = -1;
  float best = 0.0;
  for (int i = 0; i < MAX; i++) {
    if (i >= count) break;
    vec4 marble = marbles[i];
    vec2 delta = p - marble.xy;
    float r = marble.z;
    if (length(delta) > r * 2.2) continue;
    float under = length(delta - away * r) / r;
    shadow *= 1.0 - 0.45 * (1.0 - smoothstep(0.5, 1.2, under));
    shadow *= 1.0 - 0.3 * (1.0 - smoothstep(0.98, 1.2, length(delta) / r));
    // The lens focuses light into a bright spot past the shadow's center
    float focus = length(delta - away * r * 1.7) / r;
    caustic += mix(vec3(1.0), palette[int(marble.w)], 0.55) * exp(-focus * focus * 12.0) * 0.45;
    // The deepest overlap wins, so a marble pushed into another still draws whole
    float depth = (r + pixel - length(delta)) / r;
    if (depth > best) { best = depth; hit = i; }
  }
  shade = shade * max(shadow, 0.3) + caustic;

  if (hit >= 0) {
    vec4 marble = marbles[hit];
    vec3 tint = palette[int(marble.w)];
    float r = marble.z;
    vec2 delta = p - marble.xy;
    float coverage = clamp((r - length(delta)) * ratio + 0.5, 0.0, 1.0);
    vec2 q = delta / r;
    float d = length(q);
    if (d > 1.0) { q /= d; d = 1.0; }
    float z = sqrt(max(1.0 - d * d, 0.0));
    vec3 normal = vec3(q, z);

    // Magnify the middle, and bend the rim outward to see past the edge, like a thick lens.
    // Red bends less than blue, which splits the colors a little near the rim.
    vec2 inward = marble.xy + delta * (1.0 - 0.4 * refraction);
    vec2 bend = q * r * refraction * 0.9 * pow(1.0 - z, 1.5);
    vec3 seen = vec3(
      floorColor(inward + bend * 0.88).r,
      floorColor(inward + bend).g,
      floorColor(inward + bend * 1.12).b
    );
    seen = mix(seen, seen * (0.55 + tint * 0.75), 0.45) * 1.06;

    vec3 halfway = normalize(LIGHT + vec3(0.0, 0.0, 1.0));
    float facing = max(dot(normal, halfway), 0.0);
    float fresnel = pow(1.0 - z, 3.0);
    vec2 toLight = normalize(LIGHT.xy);
    vec2 direction = d > 0.0 ? q / d : vec2(0.0);
    // Light leaves the far side of the glass as a soft glow
    float glow = smoothstep(0.0, 1.0, dot(direction, -toLight)) * smoothstep(0.35, 1.0, d);
    // A thin rim, bright where it faces toward or away from the light
    float rim = smoothstep(1.0 - 2.5 / r, 1.0 - 0.6 / r, d);
    float inner = smoothstep(1.0 - 7.0 / r, 1.0 - 3.0 / r, d) * (1.0 - rim);
    float facingRim = 0.3 + 0.7 * abs(dot(direction, toLight));

    vec3 glass = seen * (1.0 - inner * 0.18)
      + fresnel * 0.3 * mix(vec3(1.0), tint, 0.35)
      + glow * 0.22 * mix(vec3(1.0), tint, 0.6)
      + pow(facing, 12.0) * 0.1
      + pow(facing, 160.0) * 1.3
      + rim * facingRim * 0.75;
    shade = mix(shade, glass, coverage);
  }

  color = vec4(shade, 1.0);
}`)
gl.useProgram(program)

interface Marble { x: number, y: number, velocityX: number, velocityY: number, radius: number, tint: number }
let marbles: Marble[] = []
const marbleData = new Float32Array(MAX * 4)

function restart (): void {
  const random: Random = sandpit.random(settings.seed)
  marbles = Array.from({ length: Math.min(settings.count, MAX) }, () => ({
    x: randomBetween(0, sandpit.width, random),
    y: randomBetween(0, sandpit.height, random),
    velocityX: 0,
    velocityY: 0,
    radius: settings.size * randomBetween(0.6, 1.4, random),
    tint: Math.floor(random() * 4),
  }))
}

sandpit.setup = restart
sandpit.reset = restart
sandpit.change = (name) => {
  if (name === 'count' || name === 'size' || name === 'seed') restart()
}

// On a phone, ask for orientation from a tap. iOS only allows the request from a tap.
if (window.DeviceOrientationEvent && matchMedia('(pointer: coarse)').matches) {
  const button = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Use tilt' })
  button.className = 'tilt'
  button.addEventListener('click', async () => {
    if (await sandpit.enableOrientation()) button.remove()
    else button.textContent = 'Tilt is not available'
  })
  document.body.append(button)
}

/**
 * Gravity, as a direction on the screen. From most to least specific: the tilt of
 * the device, the pointer's position from the center, then a slow drift.
 */
function gravity (elapsed: number): [number, number] {
  const { input, width, height } = sandpit
  if (input.orientation) {
    return [clamp(input.orientation.gamma / 45, -1, 1), clamp(input.orientation.beta / 45, -1, 1)]
  }
  if ((input.inFrame || input.pressed) && input.x !== undefined && input.y !== undefined) {
    return [(input.x / width - 0.5) * 2, (input.y / height - 0.5) * 2]
  }
  const angle = Math.sin(elapsed / 3000) * 1.2
  return [Math.sin(angle), Math.cos(angle)]
}

function collide (): void {
  for (let first = 0; first < marbles.length; first++) {
    for (let second = first + 1; second < marbles.length; second++) {
      const a = marbles[first]
      const b = marbles[second]
      if (!a || !b) continue
      const dx = b.x - a.x
      const dy = b.y - a.y
      const distance = Math.hypot(dx, dy)
      const overlap = a.radius + b.radius - distance
      if (overlap <= 0 || distance === 0) continue
      const normalX = dx / distance
      const normalY = dy / distance
      // Heavier marbles move less. Mass grows with area.
      const massA = a.radius ** 2
      const massB = b.radius ** 2
      const share = massB / (massA + massB)
      a.x -= normalX * overlap * share
      a.y -= normalY * overlap * share
      b.x += normalX * overlap * (1 - share)
      b.y += normalY * overlap * (1 - share)
      const closing = (b.velocityX - a.velocityX) * normalX + (b.velocityY - a.velocityY) * normalY
      if (closing >= 0) continue
      const impulse = (-(1 + settings.bounce) * closing) / (1 / massA + 1 / massB)
      a.velocityX -= (impulse / massA) * normalX
      a.velocityY -= (impulse / massA) * normalY
      b.velocityX += (impulse / massB) * normalX
      b.velocityY += (impulse / massB) * normalY
    }
  }
}

sandpit.loop = ({ elapsed, delta }) => {
  const { width, height } = sandpit
  const step = Math.min(delta, 50) / (1000 / 60)
  const [gravityX, gravityY] = gravity(elapsed)

  for (const marble of marbles) {
    marble.velocityX = (marble.velocityX + gravityX * 0.4 * step) * 0.995
    marble.velocityY = (marble.velocityY + gravityY * 0.4 * step) * 0.995
    marble.x += marble.velocityX * step
    marble.y += marble.velocityY * step

    // Bounce off the walls
    if (marble.x < marble.radius) { marble.x = marble.radius; marble.velocityX *= -settings.bounce }
    if (marble.x > width - marble.radius) { marble.x = width - marble.radius; marble.velocityX *= -settings.bounce }
    if (marble.y < marble.radius) { marble.y = marble.radius; marble.velocityY *= -settings.bounce }
    if (marble.y > height - marble.radius) { marble.y = height - marble.radius; marble.velocityY *= -settings.bounce }
  }

  // Bounce off each other: move overlapping marbles apart, then swap momentum along the line between them.
  // A few passes settle a pile, where pushing one marble apart pushes it into the next.
  for (let pass = 0; pass < 4; pass++) collide()

  marbles.forEach((marble, index) => {
    marbleData.set([marble.x, marble.y, marble.radius, marble.tint], index * 4)
  })
  const palette = new Float32Array(PALETTES[settings.palette].flatMap(hexToRgb))

  gl.uniform2f(uniform('resolution'), gl.drawingBufferWidth, gl.drawingBufferHeight)
  // The drawing buffer is sized at the pixel ratio, while marbles move in CSS pixels
  gl.uniform1f(uniform('ratio'), gl.drawingBufferWidth / width)
  gl.uniform1f(uniform('time'), elapsed / 1000)
  gl.uniform1f(uniform('refraction'), settings.refraction)
  gl.uniform1i(uniform('count'), marbles.length)
  gl.uniform4fv(uniform('marbles'), marbleData)
  gl.uniform3fv(uniform('palette'), palette)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
}

sandpit.start()
