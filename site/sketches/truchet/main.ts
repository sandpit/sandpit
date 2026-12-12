import Sandpit from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  size: { value: 48, min: 16, max: 160, step: 4 },
  weight: { value: 5, min: 1, max: 24, step: 1 },
  style: { value: ['Arcs', 'Diagonals', 'Triangles'] },
  ink: { value: '#ededed', color: true },
  seed: 'truchet',
}, { clear: false, record: true })

// Each tile is one shape, turned by a number of quarter turns. The seed picks the turns,
// so the same link always shows the same pattern.
let columns = 0
let rows = 0
let turns = new Float32Array(0)
let angles = new Float32Array(0)
let lastTile = -1

function build (): void {
  const random = sandpit.random(settings.seed)
  columns = Math.ceil(sandpit.width / settings.size)
  rows = Math.ceil(sandpit.height / settings.size)
  turns = Float32Array.from({ length: columns * rows }, () => Math.floor(random() * 4))
  angles = turns.slice()
}

sandpit.setup = build
sandpit.resize = build
sandpit.reset = build
sandpit.change = (name) => {
  if (name === 'seed' || name === 'size') build()
}

// A tap writes a new seed, which rebuilds the tiles through `change`
sandpit.touch = () => {
  settings.seed = Math.random().toString(36).slice(2, 8)
}

// The pointer turns each tile it passes over by one more quarter turn
sandpit.move = () => {
  const { x, y } = sandpit.input
  if (x === undefined || y === undefined) return
  const tile = Math.floor(y / settings.size) * columns + Math.floor(x / settings.size)
  if (tile === lastTile) return
  lastTile = tile
  turns[tile] = (turns[tile] ?? 0) + 1
}

function drawTile (context: CanvasRenderingContext2D, half: number): void {
  context.beginPath()
  if (settings.style === 'Arcs') {
    context.arc(-half, -half, half, 0, Math.PI / 2)
    context.moveTo(half, 0)
    context.arc(half, half, half, -Math.PI / 2, -Math.PI, true)
    context.stroke()
  } else if (settings.style === 'Diagonals') {
    context.moveTo(-half, -half)
    context.lineTo(half, half)
    context.stroke()
  } else {
    context.moveTo(-half, -half)
    context.lineTo(half, -half)
    context.lineTo(-half, half)
    context.fill()
  }
}

sandpit.loop = ({ delta }) => {
  const { context } = sandpit
  const size = settings.size
  // Ease each tile toward its turn, at the same speed on any frame rate
  const ease = 1 - Math.exp(-delta / 90)

  sandpit.fill('#0a0a0a')
  context.strokeStyle = settings.ink
  context.fillStyle = settings.ink
  context.lineWidth = settings.weight
  context.lineCap = 'round'
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const index = row * columns + column
      const angle = (angles[index] ?? 0) + ((turns[index] ?? 0) - (angles[index] ?? 0)) * ease
      angles[index] = angle
      context.save()
      context.translate(column * size + size / 2, row * size + size / 2)
      context.rotate(angle * Math.PI / 2)
      drawTile(context, size / 2)
      context.restore()
    }
  }
}

sandpit.start()
