import Sandpit from 'sandpit'

const sandpit = new Sandpit('#app', 'webgl2')
const settings = sandpit.settings({
  speed: { value: 0.4, min: 0, max: 2, step: 0.05 },
  scale: { value: 3, min: 1, max: 12, step: 0.5 },
  tint: { value: '#ff6ad5', color: true },
}, { clear: false })

// `context` is typed as WebGL2RenderingContext because the type is 'webgl2'
const gl = sandpit.context

const vertex = `#version 300 es
void main() {
  // One triangle that covers the screen
  vec2 position = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(position * 2.0 - 1.0, 0.0, 1.0);
}`

const fragment = `#version 300 es
precision highp float;
uniform vec2 resolution;
uniform vec2 pointer;
uniform float time;
uniform float scale;
uniform vec3 tint;
out vec4 color;
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * resolution) / resolution.y;
  float d = length(uv - pointer);
  float wave = sin(d * scale * 6.2831 - time) * 0.5 + 0.5;
  color = vec4(mix(vec3(0.07), tint, wave * smoothstep(1.2, 0.0, d)), 1.0);
}`

function compile (type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('Could not create a shader')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader error')
  return shader
}

const program = gl.createProgram()
gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex))
gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment))
gl.linkProgram(program)
gl.useProgram(program)
const uniform = (name: string): WebGLUniformLocation | null => gl.getUniformLocation(program, name)

function hexToRgb (hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16)
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255]
}

let pointer = [0, 0]
sandpit.loop = ({ elapsed }) => {
  const { input, width, height } = sandpit
  if (input.x !== undefined && input.y !== undefined) {
    // Pointer in the shader's units: centered, y up, height of 1
    pointer = [(input.x - width / 2) / height, (height / 2 - input.y) / height]
  }
  gl.uniform2f(uniform('resolution'), gl.drawingBufferWidth, gl.drawingBufferHeight)
  gl.uniform2f(uniform('pointer'), pointer[0] ?? 0, pointer[1] ?? 0)
  gl.uniform1f(uniform('time'), (elapsed / 1000) * settings.speed * 6)
  gl.uniform1f(uniform('scale'), settings.scale)
  gl.uniform3f(uniform('tint'), ...hexToRgb(settings.tint))
  gl.drawArrays(gl.TRIANGLES, 0, 3)
}

sandpit.start()
