import Sandpit from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  cell: { value: 8, min: 3, max: 32, step: 1 },
  rate: { value: 15, min: 1, max: 60, step: 1 },
  density: { value: 0.18, min: 0.05, max: 0.8, step: 0.05 },
  seed: 'life',
}, { clear: false, record: true })

// Conway's Game of Life. `alive` holds the cells, and `glow` fades out after a cell
// dies, so the history of the board shows as a soft trail.
let columns = 0
let rows = 0
let alive = new Uint8Array(0)
let next = new Uint8Array(0)
let glow = new Float32Array(0)
let waiting = 0

function seed (): void {
  const random = sandpit.random(settings.seed)
  columns = Math.ceil(sandpit.width / settings.cell)
  rows = Math.ceil(sandpit.height / settings.cell)
  alive = Uint8Array.from({ length: columns * rows }, () => (random() < settings.density ? 1 : 0))
  next = new Uint8Array(alive.length)
  glow = Float32Array.from(alive)
}

sandpit.setup = seed
sandpit.resize = seed
sandpit.reset = seed
sandpit.change = (name) => {
  if (name === 'cell' || name === 'density' || name === 'seed') seed()
}

function generation (): void {
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      let neighbors = 0
      for (let y = -1; y <= 1; y++) {
        for (let x = -1; x <= 1; x++) {
          if (x === 0 && y === 0) continue
          // The board wraps at the edges
          const index = ((row + y + rows) % rows) * columns + (column + x + columns) % columns
          neighbors += alive[index] ?? 0
        }
      }
      const index = row * columns + column
      next[index] = neighbors === 3 || (neighbors === 2 && alive[index] === 1) ? 1 : 0
    }
  }
  ;[alive, next] = [next, alive]
}

/** Brings cells to life along the line that a pointer moved through. */
function draw (fromX: number, fromY: number, toX: number, toY: number): void {
  const cell = settings.cell
  const steps = Math.max(1, Math.ceil(Math.hypot(toX - fromX, toY - fromY) / cell))
  for (let step = 0; step <= steps; step++) {
    const column = Math.floor((fromX + (toX - fromX) * step / steps) / cell)
    const row = Math.floor((fromY + (toY - fromY) * step / steps) / cell)
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      if (column + x < 0 || column + x >= columns || row + y < 0 || row + y >= rows) continue
      alive[(row + y) * columns + column + x] = 1
    }
  }
}

// Each pointer event moves a touch from (previousX, previousY) to (x, y)
sandpit.touch = (event) => {
  const touch = sandpit.input.touches.find(({ id }) => id === event.pointerId)
  if (touch) draw(touch.x, touch.y, touch.x, touch.y)
}
sandpit.move = (event) => {
  const touch = sandpit.input.touches.find(({ id }) => id === event.pointerId)
  if (touch?.pressed) draw(touch.previousX, touch.previousY, touch.x, touch.y)
}

const SHADES = 4

sandpit.loop = ({ delta }) => {
  const { context } = sandpit
  // Run generations at a fixed rate, whatever the frame rate
  waiting += Math.min(delta, 250)
  const interval = 1000 / settings.rate
  while (waiting >= interval) {
    generation()
    waiting -= interval
  }

  // Group the cells into a few shades, one path each, so drawing stays fast
  // Living cells use the last shade. Dead cells fade through the others.
  const fade = Math.exp(-delta / 300)
  const cell = settings.cell
  const shades = Array.from({ length: SHADES }, () => new Path2D())
  for (let index = 0; index < alive.length; index++) {
    const value = alive[index] === 1 ? 1 : (glow[index] ?? 0) * fade
    glow[index] = value
    if (value < 0.05) continue
    const level = alive[index] === 1 ? SHADES - 1 : Math.min(SHADES - 2, Math.floor(value * (SHADES - 1)))
    shades[level]?.rect((index % columns) * cell, Math.floor(index / columns) * cell, cell - 1, cell - 1)
  }

  sandpit.fill('#0a0a0a')
  shades.forEach((shade, level) => {
    context.fillStyle = level === SHADES - 1 ? '#ededed' : `oklch(${16 + level * 6}% 0 0)`
    context.fill(shade)
  })
}

sandpit.start()
