import Sandpit, { randomBetween, TWO_PI } from 'sandpit'

// WebGL1 works almost everywhere. The shader is soft, so it draws at CSS pixels.
const sandpit = new Sandpit('#app', 'webgl', { retina: false })
const settings = sandpit.settings({
  count: { value: 9, min: 1, max: 16, step: 1 },
  size: { value: 70, min: 20, max: 200, step: 1 },
  speed: { value: 1, min: 0, max: 4, step: 0.1 },
  edge: { value: ['Sharp', 'Soft', 'Contour'] },
  seed: 'metaballs',
}, { clear: false, record: true })

const MAX_BALLS = 16
const gl = sandpit.context

function compile (type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('Could not create a shader')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'The shader did not compile')
  return shader
}

// One triangle that covers the screen. The fragment shader does all the work.
const program = gl.createProgram()
gl.attachShader(program, compile(gl.VERTEX_SHADER, `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }`))
gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `
precision mediump float;
uniform vec3 balls[${MAX_BALLS}];
uniform int count;
uniform int edge;

void main() {
  // Each ball adds radius² / distance², so nearby balls melt into one shape
  float field = 0.0;
  for (int i = 0; i < ${MAX_BALLS}; i++) {
    if (i >= count) break;
    vec2 away = gl_FragCoord.xy - balls[i].xy;
    field += balls[i].z * balls[i].z / max(dot(away, away), 1.0);
  }
  float shade;
  if (edge == 0) shade = smoothstep(0.98, 1.02, field);
  else if (edge == 1) shade = smoothstep(0.3, 1.6, field);
  else {
    // Lines of equal field strength, evenly spaced on a log scale, which fade out near the centers
    float level = log2(field) * 3.0;
    float distance = abs(fract(level + 0.5) - 0.5);
    shade = (1.0 - smoothstep(0.04, 0.1, distance)) * (1.0 - smoothstep(3.0, 9.0, level)) * smoothstep(-12.0, -6.0, level);
  }
  gl_FragColor = vec4(mix(vec3(0.04), vec3(0.93), shade), 1.0);
}`))
gl.linkProgram(program)
if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'The program did not link')
gl.useProgram(program)

gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
const position = gl.getAttribLocation(program, 'position')
gl.enableVertexAttribArray(position)
gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

const uniforms = {
  balls: gl.getUniformLocation(program, 'balls'),
  count: gl.getUniformLocation(program, 'count'),
  edge: gl.getUniformLocation(program, 'edge'),
}

interface Ball { x: number, y: number, angle: number, speed: number, scale: number }
let balls: Ball[] = []

function spawn (): void {
  const random = sandpit.random(settings.seed)
  balls = Array.from({ length: MAX_BALLS }, () => ({
    x: random() * sandpit.width,
    y: random() * sandpit.height,
    angle: random() * TWO_PI,
    speed: randomBetween(0.6, 1.6, random),
    scale: randomBetween(0.6, 1.3, random),
  }))
}

sandpit.setup = spawn
sandpit.reset = spawn
sandpit.change = (name) => {
  if (name === 'seed') spawn()
}

const data = new Float32Array(MAX_BALLS * 3)

sandpit.loop = ({ delta }) => {
  const { input, width, height } = sandpit
  const step = Math.min(delta, 50) / (1000 / 60) * settings.speed
  // Pixels in the drawing buffer, which can differ from CSS pixels
  const ratio = gl.drawingBufferWidth / width
  const count = settings.count
  // Size is for an 800 pixel canvas, so small canvases show the same picture, not one big blob
  const radius = settings.size * Math.min(width, height) / 800 * ratio

  balls.forEach((ball, index) => {
    ball.x += Math.cos(ball.angle) * ball.speed * step
    ball.y += Math.sin(ball.angle) * ball.speed * step
    // Bounce off the edges
    if (ball.x < 0 || ball.x > width) ball.angle = Math.PI - ball.angle
    if (ball.y < 0 || ball.y > height) ball.angle = -ball.angle
    ball.x = Math.min(Math.max(ball.x, 0), width)
    ball.y = Math.min(Math.max(ball.y, 0), height)
    // gl_FragCoord starts at the bottom left, and the canvas starts at the top left
    data.set([ball.x * ratio, (height - ball.y) * ratio, radius * ball.scale], index * 3)
  })

  // The pointer takes the place of the last ball
  let total = count
  if (input.inFrame && input.x !== undefined && input.y !== undefined && count < MAX_BALLS) {
    data.set([input.x * ratio, (height - input.y) * ratio, radius], count * 3)
    total++
  }

  gl.uniform3fv(uniforms.balls, data)
  gl.uniform1i(uniforms.count, total)
  gl.uniform1i(uniforms.edge, ['Sharp', 'Soft', 'Contour'].indexOf(settings.edge))
  gl.drawArrays(gl.TRIANGLES, 0, 3)
}

sandpit.start()
