import Sandpit, { createNoise, TWO_PI, type Noise, type Random } from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  count: { value: 5000, min: 500, max: 15000, step: 500 },
  scale: { value: 0.002, min: 0.0005, max: 0.01, step: 0.0005 },
  speed: { value: 1.5, min: 0.2, max: 5, step: 0.1 },
  fade: { value: 0.03, min: 0, max: 0.2, step: 0.005 },
  palette: { value: { Aurora: 150, Ember: 15, Lagoon: 195, Orchid: 290 } },
  seed: 'flow',
}, { record: true })

const BACKGROUND = '#0a0a0b'
// Particles are drawn in a few color groups, one path each, which is much faster than one path per particle
const GROUPS = 8

let random: Random
let noise: Noise
let x = new Float32Array(0)
let y = new Float32Array(0)
let life = new Float32Array(0)

function place (index: number): void {
  x[index] = random() * sandpit.width
  y[index] = random() * sandpit.height
  life[index] = 2000 + random() * 6000
}

function restart (): void {
  random = sandpit.random(settings.seed)
  noise = createNoise(random)
  x = new Float32Array(settings.count)
  y = new Float32Array(settings.count)
  life = new Float32Array(settings.count)
  for (let index = 0; index < settings.count; index++) place(index)
  sandpit.fill(BACKGROUND)
}

sandpit.setup = restart
sandpit.reset = restart
sandpit.resize = restart
sandpit.change = (name) => {
  if (name === 'count' || name === 'seed') restart()
}

sandpit.loop = ({ delta, elapsed }) => {
  const { context, input, width, height } = sandpit
  context.globalCompositeOperation = 'source-over'
  context.fillStyle = `rgb(10 10 11 / ${settings.fade})`
  context.fillRect(0, 0, width, height)

  // Scale motion by frame time. Cap it, so a slow frame does not make a jump.
  const step = (Math.min(delta, 50) / (1000 / 60)) * settings.speed
  const time = elapsed / 20000
  const paths = Array.from({ length: GROUPS }, () => new Path2D())
  const pressed = input.pressed && input.x !== undefined && input.y !== undefined

  for (let index = 0; index < x.length; index++) {
    const fromX = x[index] ?? 0
    const fromY = y[index] ?? 0
    const value = noise(fromX * settings.scale, fromY * settings.scale, time)
    const angle = value * TWO_PI
    let toX = fromX + Math.cos(angle) * step
    let toY = fromY + Math.sin(angle) * step

    // Push particles away from a pressed pointer
    if (pressed) {
      const awayX = toX - (input.x ?? 0)
      const awayY = toY - (input.y ?? 0)
      const distance = Math.hypot(awayX, awayY)
      if (distance < 160 && distance > 0) {
        const push = ((160 - distance) / 160) * 6 * step
        toX += (awayX / distance) * push
        toY += (awayY / distance) * push
      }
    }

    const remaining = (life[index] ?? 0) - delta
    if (remaining <= 0 || toX < 0 || toX > width || toY < 0 || toY > height) {
      place(index)
      continue
    }
    life[index] = remaining
    x[index] = toX
    y[index] = toY

    // The noise value picks the color, so neighbors that flow together share a color
    const group = Math.min(GROUPS - 1, Math.floor(((value + 1) / 2) * GROUPS))
    const path = paths[group]
    path?.moveTo(fromX, fromY)
    path?.lineTo(toX, toY)
  }

  // Additive blending makes the busy places glow
  context.globalCompositeOperation = 'lighter'
  context.lineWidth = 1
  paths.forEach((path, group) => {
    const hue = settings.palette + group * 11
    context.strokeStyle = `oklch(${55 + group * 3}% 0.16 ${hue} / 0.45)`
    context.stroke(path)
  })
}

sandpit.start()
