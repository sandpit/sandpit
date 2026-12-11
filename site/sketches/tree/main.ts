import Sandpit, { createNoise, lerp, TWO_PI, type Noise, type Random } from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  depth: { value: 10, min: 5, max: 12, step: 1 },
  spread: { value: 0.42, min: 0.1, max: 1.2, step: 0.01 },
  wind: { value: 1, min: 0, max: 3, step: 0.1 },
  blossom: { value: { Sakura: 350, Autumn: 45, Spring: 130, Frost: 230 } },
  seed: 'tree',
})

interface Branch { length: number, angle: number, depth: number, phase: number, hue: number, children: Branch[] }
interface Petal { x: number, y: number, velocityX: number, velocityY: number, spin: number, life: number, hue: number }

let random: Random
let noise: Noise
let tree: Branch
let petals: Petal[] = []
let wind = 0

// Build the tree once from the seed. Each frame only bends it.
function grow (depth: number, length: number, angle: number): Branch {
  const branch: Branch = { length, angle, depth, phase: random() * 100, hue: (random() - 0.5) * 30, children: [] }
  if (depth < settings.depth) {
    const count = random() < 0.18 ? 3 : 2
    for (let index = 0; index < count; index++) {
      const side = count === 2 ? (index === 0 ? -1 : 1) : index - 1
      const turn = side * settings.spread * (0.6 + random() * 0.7) + (random() - 0.5) * 0.2
      branch.children.push(grow(depth + 1, length * (0.68 + random() * 0.14), turn))
    }
  }
  return branch
}

function restart (): void {
  random = sandpit.random(settings.seed)
  noise = createNoise(random)
  tree = grow(0, Math.min(sandpit.height * 0.22, sandpit.width * 0.3), 0)
  petals = []
}

sandpit.setup = restart
sandpit.reset = restart
sandpit.resize = restart
sandpit.change = (name) => {
  if (name === 'seed' || name === 'depth' || name === 'spread') restart()
}
sandpit.touch = () => {
  settings.seed = Math.random().toString(36).slice(2, 8)
}

sandpit.loop = ({ elapsed, delta }) => {
  const { context, input, width, height } = sandpit
  const step = Math.min(delta, 50) / (1000 / 60)
  const time = elapsed / 1000

  // The pointer sets the wind: left of center blows left, right blows right. Noise adds gusts.
  const target = input.x !== undefined && input.inFrame ? (input.x / width - 0.5) * 2 : 0
  wind = lerp(wind, target, 1 - Math.exp(-delta / 500))
  const gust = noise(0, time * 0.25) * 0.6
  const force = (wind + gust) * settings.wind

  // A dark sky with a soft moon behind the tree
  sandpit.fill('#0c0e14')
  const glow = context.createRadialGradient(width / 2, height * 0.42, 0, width / 2, height * 0.42, Math.max(width, height) * 0.5)
  glow.addColorStop(0, 'rgb(255 236 210 / 0.12)')
  glow.addColorStop(1, 'rgb(255 236 210 / 0)')
  context.fillStyle = glow
  context.fillRect(0, 0, width, height)

  // Collect branches into one path per depth, since every branch at a depth has the same width
  const paths = Array.from({ length: settings.depth + 1 }, () => new Path2D())
  const tips: number[] = []
  const maxDepth = settings.depth
  function draw (branch: Branch, x: number, y: number, angle: number): void {
    // Thin branches bend more. The bends add up toward the tips.
    const bend = (branch.depth + 1) / (maxDepth + 1)
    const sway = force * 0.05 * bend + noise(branch.phase, time * 0.6) * 0.06 * bend * settings.wind
    const turned = angle + branch.angle + sway
    const endX = x + Math.sin(turned) * branch.length
    const endY = y - Math.cos(turned) * branch.length
    const path = paths[branch.depth]
    path?.moveTo(x, y)
    path?.lineTo(endX, endY)
    if (branch.children.length === 0) tips.push(endX, endY, branch.hue)
    for (const child of branch.children) draw(child, endX, endY, turned)
  }
  draw(tree, width / 2, height, 0)

  context.lineCap = 'round'
  paths.forEach((path, depth) => {
    const amount = depth / maxDepth
    context.lineWidth = lerp(Math.min(width, height) * 0.028, 0.8, amount ** 0.7)
    context.strokeStyle = `oklch(${lerp(30, 52, amount)}% ${lerp(0.03, 0.05, amount)} 50)`
    context.stroke(path)
  })

  // Blossoms at the tips
  const hue = settings.blossom
  for (let index = 0; index < tips.length; index += 3) {
    const x = tips[index] ?? 0
    const y = tips[index + 1] ?? 0
    const shift = tips[index + 2] ?? 0
    context.fillStyle = `oklch(80% 0.11 ${hue + shift} / 0.85)`
    context.beginPath()
    context.arc(x, y, 2.6 + (shift + 15) / 15, 0, TWO_PI)
    context.fill()

    // Now and then a petal lets go, more often in strong wind
    if (petals.length < 240 && Math.random() < 0.0015 * step * (1 + Math.abs(force) * 3)) {
      petals.push({ x, y, velocityX: 0, velocityY: 0, spin: Math.random() * TWO_PI, life: 1, hue: hue + shift })
    }
  }

  // Petals fall and drift with the wind
  for (const petal of petals) {
    petal.velocityX += (force * 1.2 - petal.velocityX) * 0.03 * step
    petal.velocityY += (0.6 - petal.velocityY) * 0.02 * step
    petal.x += (petal.velocityX + Math.sin(petal.spin) * 0.4) * step
    petal.y += petal.velocityY * step
    petal.spin += 0.05 * step
    if (petal.y > height - 4) petal.life -= 0.01 * step
    context.save()
    context.translate(petal.x, Math.min(petal.y, height - 2))
    context.rotate(petal.spin)
    context.fillStyle = `oklch(84% 0.1 ${petal.hue} / ${Math.max(0, petal.life) * 0.9})`
    context.beginPath()
    context.ellipse(0, 0, 3.2, 1.6, 0, 0, TWO_PI)
    context.fill()
    context.restore()
  }
  petals = petals.filter((petal) => petal.life > 0 && petal.x > -20 && petal.x < width + 20)
}

sandpit.start()
