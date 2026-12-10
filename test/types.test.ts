import { expect, test } from 'bun:test'
import Sandpit from '../src'

// These checks run in `bun run typecheck`. The test body only keeps Bun from
// reporting an empty file.
test('settings infer their value types', () => {
  document.body.innerHTML = '<div id="app"></div>'
  const sandpit = new Sandpit('#app', '2d', { queryable: false })
  const settings = sandpit.settings({
    count: { value: 50, min: 1, max: 200 },
    speed: 2,
    tint: { value: '#ff00ff', color: true },
    shape: { value: ['circle', 'square'] },
    size: { value: { Small: 4, Large: 16 } },
  })
  const count: number = settings.count
  const speed: number = settings.speed
  const tint: string = settings.tint
  const shape: 'circle' | 'square' = settings.shape
  const size: 4 | 16 = settings.size
  settings.count = 10
  // @ts-expect-error a dropdown only accepts its options
  settings.shape = 'triangle'
  // @ts-expect-error a number setting only accepts numbers
  settings.count = 'lots'
  // @ts-expect-error unknown settings are not on the object
  void settings.missing

  const gl = new Sandpit(document.createElement('div'), '2d').context
  gl.fillRect satisfies CanvasRenderingContext2D['fillRect']

  expect([count, speed, tint, shape, size]).toHaveLength(5)
  sandpit.stop()
})
