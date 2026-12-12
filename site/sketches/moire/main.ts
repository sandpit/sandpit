import Sandpit, { lerp, TWO_PI } from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  pattern: { value: ['Rings', 'Lines', 'Spokes'] },
  spacing: { value: 8, min: 3, max: 30, step: 0.5 },
  weight: { value: 1.5, min: 0.5, max: 6, step: 0.25 },
  speed: { value: 1, min: 0, max: 3, step: 0.1 },
}, { clear: false, record: true })

// Two copies of one pattern. Where their lines nearly line up, large ghost shapes appear
// that neither pattern has. The second copy follows the pointer, or drifts on its own.
let centerX = 0
let centerY = 0

function pattern (context: CanvasRenderingContext2D, x: number, y: number, angle: number): void {
  const { width, height } = sandpit
  const spacing = settings.spacing
  const reach = Math.hypot(width, height)
  context.save()
  context.translate(x, y)
  context.rotate(angle)
  context.beginPath()
  if (settings.pattern === 'Rings') {
    for (let radius = spacing; radius < reach; radius += spacing) {
      context.moveTo(radius, 0)
      context.arc(0, 0, radius, 0, TWO_PI)
    }
  } else if (settings.pattern === 'Lines') {
    for (let offset = -reach; offset < reach; offset += spacing) {
      context.moveTo(offset, -reach)
      context.lineTo(offset, reach)
    }
  } else {
    const count = Math.round((TWO_PI * 160) / spacing)
    for (let index = 0; index < count; index++) {
      const turn = (index / count) * TWO_PI
      context.moveTo(0, 0)
      context.lineTo(Math.cos(turn) * reach, Math.sin(turn) * reach)
    }
  }
  context.stroke()
  context.restore()
}

sandpit.loop = ({ elapsed, delta }) => {
  const { context, input, width, height } = sandpit
  const time = (elapsed / 1000) * settings.speed
  const targetX = input.inFrame && input.x !== undefined ? input.x : width / 2 + Math.sin(time * 0.5) * width * 0.12
  const targetY = input.inFrame && input.y !== undefined ? input.y : height / 2 + Math.cos(time * 0.37) * height * 0.12
  const ease = 1 - Math.exp(-delta / 200)
  centerX = lerp(centerX || targetX, targetX, ease)
  centerY = lerp(centerY || targetY, targetY, ease)

  sandpit.fill('#0a0a0a')
  context.strokeStyle = '#ededed'
  context.lineWidth = settings.weight
  pattern(context, width / 2, height / 2, 0)
  // Difference blending turns the places where lines cross dark again
  context.globalCompositeOperation = 'difference'
  pattern(context, centerX, centerY, Math.sin(time * 0.2) * 0.08)
  context.globalCompositeOperation = 'source-over'
}

sandpit.start()
