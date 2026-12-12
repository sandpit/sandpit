import Sandpit, { createNoise, lerp, TWO_PI } from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  count: { value: 24, min: 1, max: 200, step: 1 },
  radius: { value: 140, min: 20, max: 400 },
  size: { value: 10, min: 2, max: 40 },
  speed: { value: 1, min: 0, max: 4, step: 0.1 },
  wobble: { value: 0.4, min: 0, max: 1, step: 0.05 },
  hue: { value: 200, min: 0, max: 360, step: 1 },
  trails: true,
  seed: 'play',
}, { record: true })

// One random number from 0 to 1 for each circle. The same seed gives the same numbers.
let offsets: number[] = []
// Noise gives smooth random values from -1 to 1 that change slowly
let noise = createNoise(sandpit.random(settings.seed))

function restart (): void {
  const random = sandpit.random(settings.seed)
  offsets = Array.from({ length: settings.count }, () => random())
  noise = createNoise(random)
}

sandpit.setup = restart
sandpit.change = (name) => {
  if (name === 'seed' || name === 'count') restart()
}
// A tap writes a new seed. That calls change, and updates the URL.
sandpit.touch = () => {
  settings.seed = Math.random().toString(36).slice(2, 8)
}

let centerX = sandpit.width / 2
let centerY = sandpit.height / 2

sandpit.loop = ({ elapsed, delta }) => {
  const { context, input, width, height } = sandpit
  const ease = 1 - Math.exp(-delta / 200)
  centerX = lerp(centerX, input.x ?? width / 2, ease)
  centerY = lerp(centerY, input.y ?? height / 2, ease)

  if (settings.trails) {
    // A see-through fill fades the last frames, instead of clearing them
    context.fillStyle = 'rgb(10 10 10 / 0.15)'
    context.fillRect(0, 0, width, height)
  } else {
    sandpit.fill('#0a0a0a')
  }
  // Lighter blending adds colors together, so circles glow where they overlap
  context.globalCompositeOperation = 'lighter'
  const time = (elapsed / 1000) * settings.speed
  offsets.forEach((offset, index) => {
    const angle = (index / offsets.length) * TWO_PI + time
    // Each circle reads the noise at its own place, so each one moves differently
    const wobble = 1 + noise(offset * 10, time * 0.5) * settings.wobble
    const x = centerX + Math.cos(angle) * settings.radius * wobble
    const y = centerY + Math.sin(angle) * settings.radius * wobble
    context.fillStyle = `oklch(75% 0.15 ${settings.hue + offset * 60})`
    context.beginPath()
    context.arc(x, y, settings.size * (0.5 + offset), 0, TWO_PI)
    context.fill()
  })
  context.globalCompositeOperation = 'source-over'
}

sandpit.start()
