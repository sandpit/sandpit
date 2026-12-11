import Sandpit, { createNoise, lerp, type Noise } from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  levels: { value: 14, min: 4, max: 32, step: 1 },
  cell: { value: 8, min: 4, max: 24, step: 1 },
  scale: { value: 0.003, min: 0.001, max: 0.01, step: 0.0005 },
  speed: { value: 0.4, min: 0, max: 2, step: 0.05 },
  hue: { value: 200, min: 0, max: 360, step: 1 },
  seed: 'contours',
}, { clear: false, record: true })

/**
 * Marching squares: each cell's four corners are above or below the level, which
 * makes 16 cases. Each case lists the cell edges that a contour line joins.
 * Edges: 0 top, 1 right, 2 bottom, 3 left. Corner bits: top left 8, top right 4,
 * bottom right 2, bottom left 1.
 */
const CASES: readonly (readonly number[])[] = [
  [], [3, 2], [2, 1], [3, 1], [0, 1], [0, 1, 3, 2], [0, 2], [3, 0],
  [3, 0], [0, 2], [3, 0, 2, 1], [0, 1], [3, 1], [2, 1], [3, 2], [],
]

let noise: Noise
let field = new Float32Array(0)
let hill = 0

sandpit.setup = () => { noise = createNoise(sandpit.random(settings.seed)) }
sandpit.change = (name) => {
  if (name === 'seed') noise = createNoise(sandpit.random(settings.seed))
}

sandpit.loop = ({ elapsed, delta }) => {
  const { context, input, width, height } = sandpit
  const cell = settings.cell
  const columns = Math.ceil(width / cell) + 1
  const rows = Math.ceil(height / cell) + 1
  if (field.length !== columns * rows) field = new Float32Array(columns * rows)

  // The hill grows while a pointer is down, and sinks back after
  hill = lerp(hill, input.pressed ? 1 : 0, 1 - Math.exp(-delta / 400))
  const hillX = input.x ?? 0
  const hillY = input.y ?? 0
  const time = (elapsed / 10000) * settings.speed

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = column * cell
      const y = row * cell
      let value = noise(x * settings.scale, y * settings.scale, time) * 0.5 + 0.5
      if (hill > 0.001) {
        const distance = (x - hillX) ** 2 + (y - hillY) ** 2
        value += hill * 0.6 * Math.exp(-distance / (2 * 140 ** 2))
      }
      field[row * columns + column] = value
    }
  }

  sandpit.fill('#0b0d10')
  context.lineJoin = 'round'
  for (let level = 0; level < settings.levels; level++) {
    const threshold = (level + 0.5) / settings.levels
    const path = new Path2D()
    for (let row = 0; row < rows - 1; row++) {
      for (let column = 0; column < columns - 1; column++) {
        const topLeft = field[row * columns + column] ?? 0
        const topRight = field[row * columns + column + 1] ?? 0
        const bottomRight = field[(row + 1) * columns + column + 1] ?? 0
        const bottomLeft = field[(row + 1) * columns + column] ?? 0
        const index = (topLeft > threshold ? 8 : 0) | (topRight > threshold ? 4 : 0) |
          (bottomRight > threshold ? 2 : 0) | (bottomLeft > threshold ? 1 : 0)
        const edges = CASES[index] ?? []
        if (edges.length === 0) continue

        // Where the level crosses an edge, found by linear interpolation
        const x = column * cell
        const y = row * cell
        const cross = (from: number, to: number): number => (threshold - from) / (to - from)
        const point = (edge: number): [number, number] => {
          if (edge === 0) return [x + cross(topLeft, topRight) * cell, y]
          if (edge === 1) return [x + cell, y + cross(topRight, bottomRight) * cell]
          if (edge === 2) return [x + cross(bottomLeft, bottomRight) * cell, y + cell]
          return [x, y + cross(topLeft, bottomLeft) * cell]
        }
        for (let pair = 0; pair < edges.length; pair += 2) {
          const [startX, startY] = point(edges[pair] ?? 0)
          const [endX, endY] = point(edges[pair + 1] ?? 0)
          path.moveTo(startX, startY)
          path.lineTo(endX, endY)
        }
      }
    }

    // Like a map, every fourth line is an index contour: brighter and thicker
    const index = level % 4 === 3
    const amount = level / Math.max(1, settings.levels - 1)
    context.lineWidth = index ? 1.8 : 0.9
    context.strokeStyle = `oklch(${lerp(42, 88, amount)}% ${lerp(0.09, 0.16, amount)} ${settings.hue + amount * 70} / ${index ? 1 : 0.7})`
    context.stroke(path)
  }
}

sandpit.start()
