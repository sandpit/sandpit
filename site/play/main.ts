import Sandpit from 'sandpit'

const sandpit = new Sandpit('#app', '2d')
const settings = sandpit.settings({
  size: { value: 24, min: 4, max: 96 },
  color: { value: '#ededed', color: true },
})

sandpit.loop = ({ elapsed }) => {
  const { context, input } = sandpit
  sandpit.fill('#0a0a0a')
  const x = input.x ?? sandpit.width / 2
  const y = input.y ?? sandpit.height / 2
  const r = settings.size * (1 + Math.sin(elapsed / 400) / 4)
  context.fillStyle = settings.color
  context.beginPath()
  context.arc(x, y, r, 0, Math.PI * 2)
  context.fill()
}

sandpit.start()
