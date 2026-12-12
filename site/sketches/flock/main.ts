import Sandpit, { randomBetween, TWO_PI, Vector } from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  count: { value: 240, min: 10, max: 800, step: 10 },
  speed: { value: 2.5, min: 0.5, max: 6, step: 0.1 },
  sight: { value: 50, min: 10, max: 150, step: 5 },
  separation: { value: 1.6, min: 0, max: 4, step: 0.1 },
  alignment: { value: 1, min: 0, max: 4, step: 0.1 },
  cohesion: { value: 0.8, min: 0, max: 4, step: 0.1 },
  seed: 'flock',
}, { record: true })

// Boids, after Craig Reynolds: each bird steers away from close neighbors, turns to
// match the heading of nearby ones, and moves toward their center
interface Bird { position: Vector, velocity: Vector, steer: Vector }
let birds: Bird[] = []

function spawn (): void {
  const random = sandpit.random(settings.seed)
  birds = Array.from({ length: settings.count }, () => ({
    position: new Vector(randomBetween(0, sandpit.width, random), randomBetween(0, sandpit.height, random)),
    velocity: Vector.fromAngle(random() * TWO_PI, settings.speed),
    steer: new Vector(),
  }))
}

sandpit.setup = spawn
sandpit.reset = spawn
sandpit.change = (name) => {
  if (name === 'count' || name === 'seed') spawn()
}

const MAX_FORCE = 0.06

/** The change in velocity that turns `velocity` toward `direction` at full speed. */
function toward (direction: Vector, velocity: Vector): Vector {
  if (direction.length() === 0) return direction
  return direction.setLength(settings.speed).subtract(velocity).limit(MAX_FORCE)
}

sandpit.loop = ({ delta }) => {
  const { context, input, width, height } = sandpit
  const step = Math.min(delta, 50) / (1000 / 60)
  const sight = settings.sight
  const pointer = input.inFrame || input.pressed ? input : undefined

  for (const bird of birds) {
    const apart = new Vector()
    const heading = new Vector()
    const center = new Vector()
    let neighbors = 0
    for (const other of birds) {
      if (other === bird) continue
      const distance = bird.position.distance(other.position)
      if (distance > sight) continue
      neighbors++
      heading.add(other.velocity)
      center.add(other.position)
      if (distance < sight / 2 && distance > 0) {
        apart.add(bird.position.clone().subtract(other.position).divide(distance * distance))
      }
    }
    bird.steer.set(0, 0)
    if (neighbors > 0) {
      bird.steer
        .add(toward(apart, bird.velocity).multiply(settings.separation))
        .add(toward(heading, bird.velocity).multiply(settings.alignment))
        .add(toward(center.divide(neighbors).subtract(bird.position), bird.velocity).multiply(settings.cohesion))
    }
    // The pointer is a hawk. Pressing makes it bigger.
    if (pointer?.x !== undefined && pointer.y !== undefined) {
      const away = bird.position.clone().subtract(new Vector(pointer.x, pointer.y))
      const reach = pointer.pressed ? 200 : 90
      if (away.length() < reach) bird.steer.add(toward(away, bird.velocity).multiply(4))
    }
  }

  // Move every bird after they all decide, so the order of the list does not matter
  const shapes = new Path2D()
  for (const bird of birds) {
    bird.velocity.add(bird.steer.multiply(step)).limit(settings.speed)
    bird.position.add(bird.velocity.clone().multiply(step))
    bird.position.set((bird.position.x + width) % width, (bird.position.y + height) % height)
    const nose = bird.velocity.clone().setLength(7).add(bird.position)
    const left = bird.velocity.clone().setLength(3).rotate(2.4).add(bird.position)
    const right = bird.velocity.clone().setLength(3).rotate(-2.4).add(bird.position)
    shapes.moveTo(nose.x, nose.y)
    shapes.lineTo(left.x, left.y)
    shapes.lineTo(right.x, right.y)
    shapes.closePath()
  }

  context.fillStyle = 'rgb(10 10 10 / 0.35)'
  context.fillRect(0, 0, width, height)
  context.fillStyle = '#ededed'
  context.fill(shapes)
}

sandpit.start()
