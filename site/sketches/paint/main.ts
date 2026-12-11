import Sandpit, { lerp } from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  width: { value: 12, min: 1, max: 60 },
  pressure: { value: true },
  palette: { value: { Neon: 180, Sunset: 10, Forest: 110 } },
})

sandpit.setup = () => sandpit.fill('#111')
// Resizing clears the canvas, so start a fresh page
sandpit.resize = () => sandpit.fill('#111')
sandpit.reset = () => sandpit.fill('#111')

// Draw one segment per pointer move, from where the pointer was to where it is
sandpit.move = (event) => {
  const touch = sandpit.input.touches.find((item) => item.id === event.pointerId)
  if (!touch?.pressed) return
  const { context } = sandpit
  // Each finger gets its own hue
  const hue = settings.palette + touch.id * 37
  const force = settings.pressure ? lerp(0.3, 1.5, touch.force) : 1
  context.lineCap = 'round'
  context.strokeStyle = `oklch(75% 0.2 ${hue})`
  context.lineWidth = settings.width * force
  context.beginPath()
  context.moveTo(touch.previousX, touch.previousY)
  context.lineTo(touch.x, touch.y)
  context.stroke()
}

sandpit.start()
