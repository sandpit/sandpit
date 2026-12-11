import Sandpit, { TWO_PI, type Random } from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  palette: { value: ['Sunset', 'Pool', 'Candy', 'Mono'] },
  style: { value: ['Mixed', 'Filled', 'Rings'] },
  gap: { value: 3, min: 0, max: 12, step: 0.5 },
  smallest: { value: 2, min: 1, max: 10, step: 0.5 },
  largest: { value: 140, min: 10, max: 400, step: 5 },
  seed: 'packing',
}, { clear: false, record: true })

const PALETTES = {
  Sunset: { background: '#1a1020', colors: ['#ff6b6b', '#ffd166', '#f78c6b', '#ef476f', '#fff1d0'] },
  Pool: { background: '#06141b', colors: ['#7cf0ff', '#2ec4b6', '#cbf3f0', '#3a86ff', '#e0fbfc'] },
  Candy: { background: '#141018', colors: ['#ff6ad5', '#c774e8', '#ad8cff', '#8795e8', '#94d0ff'] },
  Mono: { background: '#0c0c0c', colors: ['#f5f5f5', '#bdbdbd', '#8a8a8a', '#5c5c5c', '#e0e0e0'] },
}

interface Circle { x: number, y: number, radius: number, growing: boolean, color: number, ring: boolean }

let random: Random
let circles: Circle[] = []
let misses = 0

function restart (): void {
  random = sandpit.random(settings.seed)
  circles = []
  misses = 0
}

sandpit.setup = restart
sandpit.resize = restart
sandpit.reset = restart
sandpit.change = (name) => {
  if (name === 'seed' || name === 'gap' || name === 'smallest' || name === 'largest') restart()
}

// A tap writes a new seed. That restarts the sketch through `change`, and updates the URL.
sandpit.touch = () => {
  settings.seed = Math.random().toString(36).slice(2, 8)
}

function fits (x: number, y: number, radius: number, self?: Circle): boolean {
  const { width, height } = sandpit
  const gap = settings.gap
  if (x - radius < gap || y - radius < gap || x + radius > width - gap || y + radius > height - gap) return false
  for (const other of circles) {
    if (other === self) continue
    if (Math.hypot(x - other.x, y - other.y) < radius + other.radius + gap) return false
  }
  return true
}

sandpit.loop = ({ delta }) => {
  const { context, width, height } = sandpit
  const step = Math.min(delta, 50) / (1000 / 60)

  // Try to start new circles in empty space. After many misses in a row, the space is full.
  if (misses < 2000) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const x = random() * width
      const y = random() * height
      if (fits(x, y, settings.smallest)) {
        const ring = settings.style === 'Rings' || (settings.style === 'Mixed' && random() < 0.45)
        circles.push({ x, y, radius: settings.smallest, growing: true, color: Math.floor(random() * 5), ring })
        misses = 0
      } else {
        misses++
      }
    }
  }

  // Grow each circle until it touches an edge, another circle, or the size limit
  for (const circle of circles) {
    if (!circle.growing) continue
    const next = circle.radius + 1.4 * step
    if (next > settings.largest || !fits(circle.x, circle.y, next, circle)) circle.growing = false
    else circle.radius = next
  }

  const palette = PALETTES[settings.palette]
  sandpit.fill(palette.background)
  for (const circle of circles) {
    const color = palette.colors[circle.color] ?? '#fff'
    context.beginPath()
    if (circle.ring) {
      const lineWidth = Math.max(1, circle.radius * 0.18)
      context.lineWidth = lineWidth
      context.strokeStyle = color
      context.arc(circle.x, circle.y, circle.radius - lineWidth / 2, 0, TWO_PI)
      context.stroke()
      if (circle.radius > 12) {
        context.fillStyle = color
        context.beginPath()
        context.arc(circle.x, circle.y, circle.radius * 0.22, 0, TWO_PI)
        context.fill()
      }
    } else {
      context.fillStyle = color
      context.arc(circle.x, circle.y, circle.radius, 0, TWO_PI)
      context.fill()
    }
  }
}

sandpit.start()
