/**
 * Small WebGL2 helpers that the shader sketches share. Sandpit gives you the context
 * and keeps the viewport sized. Shader setup stays your code.
 */

/** Draws one triangle that covers the screen. Call `gl.drawArrays(gl.TRIANGLES, 0, 3)`. */
const FULLSCREEN = `#version 300 es
void main() {
  vec2 position = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(position * 2.0 - 1.0, 0.0, 1.0);
}`

function compile (gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('Could not create a shader')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? 'The shader did not compile')
  }
  return shader
}

export interface Program {
  program: WebGLProgram
  /** Finds a uniform once, then remembers it. */
  uniform: (name: string) => WebGLUniformLocation | null
}

/** Links a fragment shader with the fullscreen triangle. */
export function createProgram (gl: WebGL2RenderingContext, fragment: string): Program {
  const program = gl.createProgram()
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, FULLSCREEN))
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragment))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'The program did not link')
  }
  const locations = new Map<string, WebGLUniformLocation | null>()
  return {
    program,
    uniform: (name) => {
      if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name))
      return locations.get(name) ?? null
    },
  }
}

/** Converts `#rrggbb` to three numbers from 0 to 1. */
export function hexToRgb (hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16)
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255]
}
