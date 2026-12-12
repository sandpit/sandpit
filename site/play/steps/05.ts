import Sandpit, { lerp, TWO_PI } from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  count: { value: 24, min: 1, max: 200, step: 1 },
  radius: { value: 140, min: 20, max: 400 },
  size: { value: 10, min: 2, max: 40 },
  speed: { value: 1, min: 0, max: 4, step: 0.1 },
  color: { value: '#ededed', color: true },
})

let centerX = sandpit.width / 2
let centerY = sandpit.height / 2

sandpit.loop = ({ elapsed, delta }) => {
  const { context, input, width, height } = sandpit
  const ease = 1 - Math.exp(-delta / 200)
  centerX = lerp(centerX, input.x ?? width / 2, ease)
  centerY = lerp(centerY, input.y ?? height / 2, ease)

  sandpit.fill('#0a0a0a')
  context.fillStyle = settings.color
  const time = (elapsed / 1000) * settings.speed
  for (let index = 0; index < settings.count; index++) {
    // Space the circles evenly around the ring
    const angle = (index / settings.count) * TWO_PI + time
    const x = centerX + Math.cos(angle) * settings.radius
    const y = centerY + Math.sin(angle) * settings.radius
    context.beginPath()
    context.arc(x, y, settings.size, 0, TWO_PI)
    context.fill()
  }
}

sandpit.start()
