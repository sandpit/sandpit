import Sandpit, { randomBetween, randomFrom, TWO_PI, type Random } from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  speed: { value: 1, min: 0.1, max: 4, step: 0.1 },
  damping: { value: 0.006, min: 0.001, max: 0.03, step: 0.001 },
  detune: { value: 0.012, min: 0, max: 0.05, step: 0.001 },
  ink: { value: '#ededed', color: true },
  seed: 'harmonograph',
}, { record: true })

// A harmonograph draws with two pendulums on each axis. Frequencies close to whole-number
// ratios make the figure, and a small detune makes it turn slowly as it decays.
interface Pendulum { frequency: number, phase: number, amplitude: number }

let random: Random
let pendulums: Pendulum[] = []
let time = 0
let previous: { x: number, y: number } | undefined

function nextFigure (): void {
  const ratios = [1, 2, 3, 4]
  pendulums = Array.from({ length: 4 }, () => ({
    frequency: (randomFrom(ratios, random) ?? 1) + randomBetween(-settings.detune, settings.detune, random),
    phase: random() * TWO_PI,
    amplitude: randomBetween(0.4, 1, random),
  }))
  time = 0
  previous = undefined
  sandpit.clear()
}

function restart (): void {
  random = sandpit.random(settings.seed)
  nextFigure()
}

sandpit.setup = restart
sandpit.reset = restart
// The canvas clears when it changes size, so start the figure again
sandpit.resize = nextFigure
sandpit.touch = nextFigure
sandpit.change = (name) => {
  if (name === 'seed' || name === 'detune') restart()
}

function position (t: number): { x: number, y: number } {
  const { width, height } = sandpit
  const decay = Math.exp(-settings.damping * t)
  const swing = (pendulum: Pendulum | undefined): number =>
    pendulum ? pendulum.amplitude * Math.sin(pendulum.frequency * t + pendulum.phase) : 0
  const scale = Math.min(width, height) * 0.22 * decay
  return {
    x: width / 2 + (swing(pendulums[0]) + swing(pendulums[1])) * scale,
    y: height / 2 + (swing(pendulums[2]) + swing(pendulums[3])) * scale,
  }
}

sandpit.loop = ({ delta }) => {
  const { context } = sandpit
  if (Math.exp(-settings.damping * time) < 0.03) nextFigure()

  // Many small steps per frame keep the curve smooth at any speed
  const steps = 24
  const step = (Math.min(delta, 50) / 1000) * settings.speed * 9 / steps
  context.beginPath()
  if (previous) context.moveTo(previous.x, previous.y)
  for (let index = 0; index < steps; index++) {
    time += step
    const point = position(time)
    if (previous) context.lineTo(point.x, point.y)
    else context.moveTo(point.x, point.y)
    previous = point
  }
  context.strokeStyle = settings.ink
  context.globalAlpha = 0.55
  context.lineWidth = 0.8
  context.stroke()
  context.globalAlpha = 1
}

sandpit.start()
