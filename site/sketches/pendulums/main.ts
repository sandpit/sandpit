import Sandpit, { TWO_PI } from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  count: { value: 20, min: 4, max: 60, step: 1 },
  cycle: { value: 20, min: 4, max: 60, step: 1 },
  swings: { value: 6, min: 2, max: 40, step: 1 },
  reach: { value: 0.8, min: 0.1, max: 1, step: 0.05 },
  trails: true,
}, { clear: false })

// A pendulum wave, seen from above. In one cycle, the first pendulum swings `swings`
// times, and each next one swings once more. So every pendulum is back at the start
// together at the end of each cycle, and the motion loops perfectly.
let recording = false

// A tap records exactly one cycle, so the video loops without a seam
sandpit.touch = () => {
  if (recording) return
  recording = true
  sandpit.record({ frames: settings.cycle * 30, fps: 30, name: 'pendulum-wave' })
    .catch((error: unknown) => console.error(error))
    .finally(() => { recording = false })
}

sandpit.loop = ({ elapsed }) => {
  const { context, width, height } = sandpit
  const count = settings.count
  const time = (elapsed / 1000) % settings.cycle
  const gap = height / (count + 1)
  const reach = (width / 2) * settings.reach - 12
  const radius = Math.max(2, Math.min(9, gap * 0.3))

  if (settings.trails) {
    context.fillStyle = 'rgb(10 10 10 / 0.45)'
    context.fillRect(0, 0, width, height)
  } else {
    sandpit.fill('#0a0a0a')
  }

  context.strokeStyle = '#262626'
  context.lineWidth = 1
  context.beginPath()
  context.moveTo(width / 2, gap / 2)
  context.lineTo(width / 2, height - gap / 2)
  context.stroke()

  for (let index = 0; index < count; index++) {
    const swings = settings.swings + index
    const x = width / 2 + Math.sin(TWO_PI * swings * time / settings.cycle) * reach
    const y = gap * (index + 1)
    context.fillStyle = `oklch(${60 + (index / count) * 33}% 0 0)`
    context.beginPath()
    context.arc(x, y, radius, 0, TWO_PI)
    context.fill()
  }
}

sandpit.start()
