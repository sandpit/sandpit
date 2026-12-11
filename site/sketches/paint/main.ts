import Sandpit, { createNoise, lerp, TWO_PI } from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  width: { value: 8, min: 1, max: 60 },
  symmetry: { value: 6, min: 1, max: 16, step: 1 },
  mirror: true,
  pressure: true,
  palette: { value: { Neon: 180, Sunset: 10, Forest: 110, Violet: 290 } },
}, { record: true })

const BACKGROUND = '#0b0b0e'
const paper = (): void => sandpit.fill(BACKGROUND)
sandpit.setup = paper
// Resizing clears the canvas, so start a fresh page
sandpit.resize = paper
sandpit.reset = paper

/**
 * Draws one segment, repeated around the center `symmetry` times. With `mirror`,
 * each copy is also flipped, like a kaleidoscope.
 */
function stroke (fromX: number, fromY: number, toX: number, toY: number, lineWidth: number, hue: number): void {
  const { context, width, height } = sandpit
  context.save()
  context.translate(width / 2, height / 2)
  context.lineCap = 'round'
  context.lineWidth = lineWidth
  context.strokeStyle = `oklch(75% 0.19 ${hue})`
  for (let copy = 0; copy < settings.symmetry; copy++) {
    context.rotate(TWO_PI / settings.symmetry)
    for (const flip of settings.mirror && settings.symmetry > 1 ? [1, -1] : [1]) {
      context.beginPath()
      context.moveTo((fromX - width / 2) * flip, fromY - height / 2)
      context.lineTo((toX - width / 2) * flip, toY - height / 2)
      context.stroke()
    }
  }
  context.restore()
}

// Milliseconds since someone drew. It starts high, so the ghost brush draws at once.
let idle = 3000
// Draw one segment per pointer move, from where the pointer was to where it is
sandpit.move = (event) => {
  const touch = sandpit.input.touches.find((item) => item.id === event.pointerId)
  if (!touch?.pressed) return
  idle = 0
  // Each finger gets its own hue
  const hue = settings.palette + touch.id * 37
  const force = settings.pressure ? lerp(0.3, 1.5, touch.force) : 1
  stroke(touch.previousX, touch.previousY, touch.x, touch.y, settings.width * force, hue)
}

// When nobody has drawn for a few seconds, a ghost brush wanders on noise. It draws
// for a while, fades the page out, and starts again.
const noise = createNoise(sandpit.random('paint'))
const GHOST_DRAW = 12000
const GHOST_FADE = 1500
let ghost: [number, number] | undefined
let ghostTime = 0

sandpit.loop = ({ elapsed, delta }) => {
  idle += delta
  if (sandpit.input.pressed || idle < 3000) {
    ghost = undefined
    ghostTime = 0
    return
  }
  const { context, width, height } = sandpit
  ghostTime += delta
  if (ghostTime > GHOST_DRAW + GHOST_FADE) {
    paper()
    ghostTime = 0
    ghost = undefined
  }
  if (ghostTime > GHOST_DRAW) {
    context.fillStyle = 'rgb(11 11 14 / 0.12)'
    context.fillRect(0, 0, width, height)
    return
  }
  const time = elapsed / 6000
  const next: [number, number] = [
    width / 2 + noise(time, 0) * width * 0.45,
    height / 2 + noise(0, time) * height * 0.45,
  ]
  if (ghost) {
    const hue = settings.palette + noise(time * 2, 5) * 60
    const lineWidth = settings.width * lerp(0.3, 1.2, (noise(time * 3, 9) + 1) / 2)
    stroke(ghost[0], ghost[1], next[0], next[1], lineWidth, hue)
  }
  ghost = next
}

sandpit.start()
