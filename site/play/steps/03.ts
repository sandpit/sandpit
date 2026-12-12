import Sandpit from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  radius: { value: 140, min: 20, max: 400 },
  size: { value: 20, min: 2, max: 80 },
  speed: { value: 1, min: 0, max: 4, step: 0.1 },
  color: { value: '#ededed', color: true },
})

sandpit.loop = ({ elapsed }) => {
  const { context, width, height } = sandpit
  const time = (elapsed / 1000) * settings.speed
  const x = width / 2 + Math.cos(time) * settings.radius
  const y = height / 2 + Math.sin(time) * settings.radius

  sandpit.fill('#0a0a0a')
  context.fillStyle = settings.color
  context.beginPath()
  context.arc(x, y, settings.size, 0, Math.PI * 2)
  context.fill()
}

sandpit.start()
