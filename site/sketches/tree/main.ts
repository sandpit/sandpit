import Sandpit, { createNoise, lerp, type Random } from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  depth: { value: 10, min: 2, max: 13, step: 1 },
  spread: { value: 24, min: 0, max: 90, step: 1 },
  shrink: { value: 0.75, min: 0.5, max: 0.85, step: 0.01 },
  wind: { value: 1, min: 0, max: 3, step: 0.1 },
  tips: { value: ['Blossom', 'Leaves', 'None'] },
  seed: 'tree',
}, { clear: false, record: true })

const TIPS = { Blossom: 'oklch(82% 0.09 350)', Leaves: 'oklch(78% 0.12 140)' }

let noise = createNoise(sandpit.random(settings.seed))
let lean = 0

sandpit.change = (name) => {
  if (name === 'seed') noise = createNoise(sandpit.random(settings.seed))
}

// Each depth gets its own path, so a frame strokes once per line width
let branches: Path2D[] = []
let tips = new Path2D()

/**
 * Draws a branch, then two smaller ones from its end. The random function starts from
 * the seed each frame, so every branch gets the same shape each frame and only the wind moves it.
 */
function branch (random: Random, x: number, y: number, length: number, angle: number, level: number, time: number): void {
  const depth = settings.depth
  // Thin branches sway more than the trunk
  const sway = noise(level * 0.7, x * 0.002, time) * 0.12 * settings.wind * (level / depth)
  const turn = angle + sway + lean * 0.04 * level
  const endX = x + Math.sin(turn) * length
  const endY = y - Math.cos(turn) * length
  const path = branches[level]
  path?.moveTo(x, y)
  path?.lineTo(endX, endY)

  if (level + 1 >= depth) {
    tips.moveTo(endX + 2.5, endY)
    tips.arc(endX, endY, 2.5, 0, Math.PI * 2)
    return
  }
  const spread = (settings.spread * Math.PI) / 180
  const shrink = settings.shrink
  branch(random, endX, endY, length * lerp(shrink - 0.08, shrink + 0.05, random()), turn - spread * lerp(0.5, 1.3, random()), level + 1, time)
  branch(random, endX, endY, length * lerp(shrink - 0.08, shrink + 0.05, random()), turn + spread * lerp(0.5, 1.3, random()), level + 1, time)
}

sandpit.loop = ({ elapsed, delta }) => {
  const { context, input, width, height } = sandpit
  // The pointer pushes the wind left or right
  const target = input.inFrame && input.x !== undefined ? (input.x / width - 0.5) * 2 : 0
  lean = lerp(lean, target, 1 - Math.exp(-delta / 500))

  branches = Array.from({ length: settings.depth }, () => new Path2D())
  tips = new Path2D()
  const trunk = Math.min(height * 0.22, width * 0.3)
  branch(sandpit.random(settings.seed), width / 2, height, trunk, 0, 0, elapsed / 2500)

  sandpit.fill('#0a0a0a')
  context.lineCap = 'round'
  branches.forEach((path, level) => {
    context.lineWidth = Math.max(0.6, trunk * 0.07 * settings.shrink ** level)
    context.strokeStyle = `oklch(${88 - level * 3}% 0 0)`
    context.stroke(path)
  })
  if (settings.tips !== 'None') {
    context.fillStyle = TIPS[settings.tips]
    context.fill(tips)
  }
}

sandpit.start()
