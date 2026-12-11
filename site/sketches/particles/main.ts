import Sandpit, { randomBetween, TWO_PI, Vector, type Random } from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  count: { value: 300, min: 10, max: 2000, step: 10 },
  speed: { value: 1, min: 0.1, max: 5, step: 0.1 },
  size: { value: 2, min: 1, max: 12, step: 0.5 },
  tint: { value: '#7cf0ff', color: true },
  trails: true,
  seed: 'sandpit',
}, { record: true })

interface Particle { position: Vector, velocity: Vector }
let particles: Particle[] = []

// The same seed always makes the same particles, so a shared link shows the same sketch
function spawn (): void {
  const random: Random = sandpit.random(settings.seed)
  particles = Array.from({ length: settings.count }, () => ({
    position: new Vector(randomBetween(0, sandpit.width, random), randomBetween(0, sandpit.height, random)),
    velocity: Vector.fromAngle(random() * TWO_PI, randomBetween(0.5, 1.5, random)),
  }))
}

sandpit.setup = spawn
sandpit.change = (name) => {
  if (name === 'count' || name === 'seed') spawn()
}
sandpit.reset = spawn

sandpit.loop = ({ delta }) => {
  const { context, input, width, height } = sandpit
  if (settings.trails) {
    context.fillStyle = 'rgb(17 17 17 / 0.2)'
    context.fillRect(0, 0, width, height)
  } else {
    sandpit.fill('#111')
  }

  // Scale motion by frame time, so it looks the same at 60Hz and 120Hz
  const step = (delta / (1000 / 60)) * settings.speed
  const pointer = input.pressed && input.x !== undefined && input.y !== undefined
    ? new Vector(input.x, input.y)
    : undefined

  // Additive blending makes overlapping particles glow
  context.globalCompositeOperation = 'lighter'
  context.fillStyle = settings.tint
  for (const { position, velocity } of particles) {
    if (pointer) velocity.add(pointer.clone().subtract(position).setLength(0.15)).limit(4)
    position.add(velocity.clone().multiply(step))
    position.set((position.x + width) % width, (position.y + height) % height)
    context.beginPath()
    context.arc(position.x, position.y, settings.size, 0, TWO_PI)
    context.fill()
  }
  context.globalCompositeOperation = 'source-over'
}

sandpit.start()
