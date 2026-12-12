import Sandpit from 'sandpit'

const sandpit = new Sandpit('#app', '2d')

sandpit.loop = () => {
  const { context, width, height } = sandpit
  sandpit.fill('#0a0a0a')
  context.fillStyle = '#ededed'
  context.beginPath()
  context.arc(width / 2, height / 2, 40, 0, Math.PI * 2)
  context.fill()
}

sandpit.start()
