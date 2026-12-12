import Sandpit, { lerp } from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  radius: { value: 140, min: 20, max: 400 },
  size: { value: 20, min: 2, max: 80 },
  speed: { value: 1, min: 0, max: 4, step: 0.1 },
  color: { value: '#ededed', color: true },
})

let centerX = sandpit.width / 2
let centerY = sandpit.height / 2

sandpit.loop = ({ elapsed, delta }) => {
  const { context, input, width, height } = sandpit
  // Move part of the way to the pointer each frame. With delta, it is the same at any frame rate.
  const ease = 1 - Math.exp(-delta / 200)
  centerX = lerp(centerX, input.x ?? width / 2, ease)
  centerY = lerp(centerY, input.y ?? height / 2, ease)

  const time = (elapsed / 1000) * settings.speed
  const x = centerX + Math.cos(time) * settings.radius
  const y = centerY + Math.sin(time) * settings.radius

  sandpit.fill('#0a0a0a')
  context.fillStyle = settings.color
  context.beginPath()
  context.arc(x, y, settings.size, 0, Math.PI * 2)
  context.fill()
}

sandpit.start()
