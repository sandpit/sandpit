import Sandpit from 'sandpit'

const sandpit = new Sandpit('#app', '2d')

sandpit.loop = ({ elapsed }) => {
  const { context, width, height } = sandpit
  const time = elapsed / 1000
  const x = width / 2 + Math.cos(time) * 140
  const y = height / 2 + Math.sin(time) * 140

  sandpit.fill('#0a0a0a')
  context.fillStyle = '#ededed'
  context.beginPath()
  context.arc(x, y, 20, 0, Math.PI * 2)
  context.fill()
}

sandpit.start()
