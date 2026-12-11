import Sandpit, { clamp, TWO_PI } from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  spacing: { value: 24, min: 10, max: 60, step: 1 },
  reach: { value: 150, min: 40, max: 400, step: 5 },
  push: { value: 1, min: 0.1, max: 3, step: 0.1 },
  stiffness: { value: 0.05, min: 0.005, max: 0.2, step: 0.005 },
  damping: { value: 0.1, min: 0.01, max: 0.5, step: 0.01 },
  hue: { value: 190, min: 0, max: 360, step: 1 },
}, { clear: false, record: true })

// Each dot is a spring: it is pushed away by the pointer and pulled back to its home
let homeX = new Float32Array(0)
let homeY = new Float32Array(0)
let x = new Float32Array(0)
let y = new Float32Array(0)
let velocityX = new Float32Array(0)
let velocityY = new Float32Array(0)

function layout (): void {
  const { width, height } = sandpit
  const spacing = settings.spacing
  const columns = Math.floor(width / spacing)
  const rows = Math.floor(height / spacing)
  // Center the grid in the canvas
  const offsetX = (width - (columns - 1) * spacing) / 2
  const offsetY = (height - (rows - 1) * spacing) / 2
  const count = columns * rows
  homeX = new Float32Array(count)
  homeY = new Float32Array(count)
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      homeX[row * columns + column] = offsetX + column * spacing
      homeY[row * columns + column] = offsetY + row * spacing
    }
  }
  x = homeX.slice()
  y = homeY.slice()
  velocityX = new Float32Array(count)
  velocityY = new Float32Array(count)
}

sandpit.setup = layout
sandpit.resize = layout
sandpit.reset = layout
sandpit.change = (name) => {
  if (name === 'spacing') layout()
}

// Colors go in a few groups, one path each, by how far a dot is from home
const GROUPS = 6

sandpit.loop = ({ elapsed, delta }) => {
  const { context, input, width, height } = sandpit
  const step = Math.min(delta, 50) / (1000 / 60)

  // With no pointer over the canvas, a ghost pointer wanders through the dots
  let pointerX: number
  let pointerY: number
  if ((input.inFrame || input.pressed) && input.x !== undefined && input.y !== undefined) {
    pointerX = input.x
    pointerY = input.y
  } else {
    const time = elapsed / 1000
    pointerX = width / 2 + Math.sin(time * 0.7) * width * 0.35
    pointerY = height / 2 + Math.sin(time * 1.1 + 1) * height * 0.3
  }

  const reach = settings.reach
  const paths = Array.from({ length: GROUPS }, () => new Path2D())
  for (let index = 0; index < x.length; index++) {
    let dotX = x[index] ?? 0
    let dotY = y[index] ?? 0
    const restX = homeX[index] ?? 0
    const restY = homeY[index] ?? 0
    let speedX = velocityX[index] ?? 0
    let speedY = velocityY[index] ?? 0

    const awayX = dotX - pointerX
    const awayY = dotY - pointerY
    const distance = Math.hypot(awayX, awayY)
    if (distance < reach && distance > 0.01) {
      const strength = ((1 - distance / reach) ** 2) * 4 * settings.push
      speedX += (awayX / distance) * strength * step
      speedY += (awayY / distance) * strength * step
    }
    speedX += ((restX - dotX) * settings.stiffness - speedX * settings.damping) * step
    speedY += ((restY - dotY) * settings.stiffness - speedY * settings.damping) * step
    dotX += speedX * step
    dotY += speedY * step

    x[index] = dotX
    y[index] = dotY
    velocityX[index] = speedX
    velocityY[index] = speedY

    const displacement = Math.hypot(dotX - restX, dotY - restY)
    const group = clamp(Math.floor(displacement / 8), 0, GROUPS - 1)
    const radius = 1.4 + group * 0.5
    const path = paths[group]
    path?.moveTo(dotX + radius, dotY)
    path?.arc(dotX, dotY, radius, 0, TWO_PI)
  }

  sandpit.fill('#08090b')
  paths.forEach((path, group) => {
    const amount = group / (GROUPS - 1)
    context.fillStyle = `oklch(${45 + amount * 45}% ${0.04 + amount * 0.14} ${settings.hue + amount * 60})`
    context.fill(path)
  })
}

sandpit.start()
