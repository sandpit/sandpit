import Sandpit, { TWO_PI } from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  count: { value: 24, min: 1, max: 200, step: 1 },
  radius: { value: 140, min: 20, max: 400 },
  size: { value: 10, min: 2, max: 40 },
  speed: { value: 1, min: 0, max: 4, step: 0.1 },
  color: { value: '#ededed', color: true },
  seed: 'play',
})

// One random number from 0 to 1 for each circle. The same seed gives the same numbers.
let offsets: number[] = []

function restart (): void {
  const random = sandpit.random(settings.seed)
  offsets = Array.from({ length: settings.count }, () => random())
}

sandpit.setup = restart
sandpit.change = (name) => {
  if (name === 'seed' || name === 'count') restart()
}
// A tap writes a new seed. That calls change, and updates the URL.
sandpit.touch = () => {
  settings.seed = Math.random().toString(36).slice(2, 8)
}

sandpit.loop = ({ elapsed }) => {
  const { context, width, height } = sandpit
  sandpit.fill('#0a0a0a')
  context.fillStyle = settings.color
  const time = (elapsed / 1000) * settings.speed
  offsets.forEach((offset, index) => {
    const angle = (index / offsets.length) * TWO_PI + time
    const x = width / 2 + Math.cos(angle) * settings.radius
    const y = height / 2 + Math.sin(angle) * settings.radius
    context.beginPath()
    context.arc(x, y, settings.size * (0.5 + offset), 0, TWO_PI)
    context.fill()
  })
}

sandpit.start()
