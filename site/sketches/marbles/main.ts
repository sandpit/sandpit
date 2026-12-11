import Sandpit, { clamp, randomBetween, TWO_PI, type Random } from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  count: { value: 70, min: 5, max: 250, step: 5 },
  size: { value: 22, min: 6, max: 60, step: 1 },
  bounce: { value: 0.55, min: 0, max: 0.95, step: 0.05 },
  palette: { value: ['Glass', 'Candy', 'Mono'] },
  seed: 'marbles',
})

const PALETTES = {
  Glass: [190, 160, 220, 250],
  Candy: [350, 20, 300, 60],
  Mono: [0],
}

interface Marble { x: number, y: number, velocityX: number, velocityY: number, radius: number, hue: number, chroma: number }
let marbles: Marble[] = []

function restart (): void {
  const random: Random = sandpit.random(settings.seed)
  const hues = PALETTES[settings.palette]
  const chroma = settings.palette === 'Mono' ? 0 : 0.15
  marbles = Array.from({ length: settings.count }, () => ({
    x: randomBetween(0, sandpit.width, random),
    y: randomBetween(0, sandpit.height, random),
    velocityX: 0,
    velocityY: 0,
    radius: settings.size * randomBetween(0.6, 1.4, random),
    hue: hues[Math.floor(random() * hues.length)] ?? 0,
    chroma,
  }))
}

sandpit.setup = restart
sandpit.reset = restart
sandpit.change = (name) => {
  if (name === 'count' || name === 'size' || name === 'palette' || name === 'seed') restart()
}

// On a phone, ask for orientation from a tap. iOS only allows the request from a tap.
if (window.DeviceOrientationEvent && matchMedia('(pointer: coarse)').matches) {
  const button = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Use tilt' })
  button.className = 'tilt'
  button.addEventListener('click', async () => {
    if (await sandpit.enableOrientation()) button.remove()
    else button.textContent = 'Tilt is not available'
  })
  document.body.append(button)
}

/**
 * Gravity, as a direction on the screen. From most to least specific: the tilt of
 * the device, the pointer's position from the center, then a slow drift.
 */
function gravity (elapsed: number): [number, number] {
  const { input, width, height } = sandpit
  if (input.orientation) {
    return [clamp(input.orientation.gamma / 45, -1, 1), clamp(input.orientation.beta / 45, -1, 1)]
  }
  if ((input.inFrame || input.pressed) && input.x !== undefined && input.y !== undefined) {
    return [(input.x / width - 0.5) * 2, (input.y / height - 0.5) * 2]
  }
  const angle = Math.sin(elapsed / 3000) * 1.2
  return [Math.sin(angle), Math.cos(angle)]
}

function collide (): void {
  for (let first = 0; first < marbles.length; first++) {
    for (let second = first + 1; second < marbles.length; second++) {
      const a = marbles[first]
      const b = marbles[second]
      if (!a || !b) continue
      const dx = b.x - a.x
      const dy = b.y - a.y
      const distance = Math.hypot(dx, dy)
      const overlap = a.radius + b.radius - distance
      if (overlap <= 0 || distance === 0) continue
      const normalX = dx / distance
      const normalY = dy / distance
      // Heavier marbles move less. Mass grows with area.
      const massA = a.radius ** 2
      const massB = b.radius ** 2
      const share = massB / (massA + massB)
      a.x -= normalX * overlap * share
      a.y -= normalY * overlap * share
      b.x += normalX * overlap * (1 - share)
      b.y += normalY * overlap * (1 - share)
      const closing = (b.velocityX - a.velocityX) * normalX + (b.velocityY - a.velocityY) * normalY
      if (closing >= 0) continue
      const impulse = (-(1 + settings.bounce) * closing) / (1 / massA + 1 / massB)
      a.velocityX -= (impulse / massA) * normalX
      a.velocityY -= (impulse / massA) * normalY
      b.velocityX += (impulse / massB) * normalX
      b.velocityY += (impulse / massB) * normalY
    }
  }
}

sandpit.loop = ({ elapsed, delta }) => {
  const { context, width, height } = sandpit
  const step = Math.min(delta, 50) / (1000 / 60)
  const [gravityX, gravityY] = gravity(elapsed)

  for (const marble of marbles) {
    marble.velocityX = (marble.velocityX + gravityX * 0.4 * step) * 0.995
    marble.velocityY = (marble.velocityY + gravityY * 0.4 * step) * 0.995
    marble.x += marble.velocityX * step
    marble.y += marble.velocityY * step

    // Bounce off the walls
    if (marble.x < marble.radius) { marble.x = marble.radius; marble.velocityX *= -settings.bounce }
    if (marble.x > width - marble.radius) { marble.x = width - marble.radius; marble.velocityX *= -settings.bounce }
    if (marble.y < marble.radius) { marble.y = marble.radius; marble.velocityY *= -settings.bounce }
    if (marble.y > height - marble.radius) { marble.y = height - marble.radius; marble.velocityY *= -settings.bounce }
  }

  // Bounce off each other: move overlapping marbles apart, then swap momentum along the line between them.
  // A few passes settle a pile, where pushing one marble apart pushes it into the next.
  for (let pass = 0; pass < 4; pass++) collide()

  sandpit.fill('#101114')
  // Shadows first, so no shadow falls on a marble
  context.fillStyle = 'rgb(0 0 0 / 0.35)'
  for (const marble of marbles) {
    context.beginPath()
    context.ellipse(marble.x + marble.radius * 0.18, marble.y + marble.radius * 0.28, marble.radius, marble.radius * 0.92, 0, 0, TWO_PI)
    context.fill()
  }
  for (const marble of marbles) {
    const { x, y, radius, hue, chroma } = marble
    const shine = context.createRadialGradient(x - radius * 0.35, y - radius * 0.4, radius * 0.05, x, y, radius)
    shine.addColorStop(0, `oklch(97% ${chroma * 0.3} ${hue})`)
    shine.addColorStop(0.35, `oklch(72% ${chroma} ${hue})`)
    shine.addColorStop(1, `oklch(32% ${chroma * 0.8} ${hue})`)
    context.fillStyle = shine
    context.beginPath()
    context.arc(x, y, radius, 0, TWO_PI)
    context.fill()
  }
}

sandpit.start()
