import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import Sandpit from '../src'
import * as recorder from '../src/record'
import type { FakeContext2D } from './setup'

// Run animation frames by hand, so tests control time
let frames: FrameRequestCallback[] = []
globalThis.requestAnimationFrame = (callback) => frames.push(callback)
globalThis.cancelAnimationFrame = () => { frames = [] }
function runFrame (time: number): void {
  const pending = frames
  frames = []
  for (const callback of pending) callback(time)
}

function sizedCanvas (width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  Object.defineProperty(canvas, 'clientWidth', { value: width })
  Object.defineProperty(canvas, 'clientHeight', { value: height })
  canvas.getBoundingClientRect = () => DOMRect.fromRect({ x: 10, y: 20, width, height })
  document.body.appendChild(canvas)
  return canvas
}

function fakeContext (sandpit: Sandpit<'2d'>): FakeContext2D {
  // The fake from setup.ts stands in for the real context in happy-dom
  return sandpit.context as unknown as FakeContext2D
}

function pointer (type: string, init: PointerEventInit): PointerEvent {
  return new PointerEvent(type, { bubbles: true, pointerId: 1, pointerType: 'touch', ...init })
}

// Report visibility by hand, so tests control when the canvas is on screen
let visibilityCallbacks: Array<(visible: boolean) => void> = []
class FakeIntersectionObserver implements IntersectionObserver {
  readonly root = null
  readonly rootMargin = '0px'
  readonly scrollMargin = '0px'
  readonly thresholds = [0]
  constructor (callback: IntersectionObserverCallback) {
    visibilityCallbacks.push((visible) => {
      const target = document.body
      const rect = target.getBoundingClientRect()
      callback([{
        boundingClientRect: rect,
        intersectionRatio: visible ? 1 : 0,
        intersectionRect: rect,
        isIntersecting: visible,
        rootBounds: null,
        target,
        time: 0,
      }], this)
    })
  }

  observe (): void {}
  unobserve (): void {}
  disconnect (): void {}
  takeRecords (): IntersectionObserverEntry[] { return [] }
}
globalThis.IntersectionObserver = FakeIntersectionObserver
function setVisible (visible: boolean): void {
  for (const callback of visibilityCallbacks) callback(visible)
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

/** The panel loads Tweakpane first, so it shows a moment after settings(). */
async function panelShown (): Promise<void> {
  for (let tries = 0; tries < 100 && !document.querySelector('.tp-dfwv'); tries++) await sleep(5)
  expect(document.querySelector('.tp-dfwv')).not.toBeNull()
}

let sandpit: Sandpit<'2d'> | undefined
beforeEach(() => {
  frames = []
  visibilityCallbacks = []
  window.history.replaceState(null, '', '/sketch?other=keep')
  document.body.innerHTML = '<div id="app"></div>'
})
afterEach(() => {
  sandpit?.stop()
  sandpit = undefined
})

describe('canvas', () => {
  test('adds a canvas to a container found by selector', () => {
    sandpit = new Sandpit('#app', '2d')
    expect(sandpit.canvas.parentElement?.id).toBe('app')
  })

  test('draws on a canvas you pass in, and leaves it in place on stop', () => {
    const canvas = sizedCanvas(100, 100)
    sandpit = new Sandpit(canvas, '2d')
    expect(sandpit.canvas).toBe(canvas)
    sandpit.stop()
    expect(canvas.isConnected).toBe(true)
  })

  test('removes a canvas it made on stop', () => {
    sandpit = new Sandpit('#app', '2d')
    const canvas = sandpit.canvas
    sandpit.stop()
    expect(canvas.isConnected).toBe(false)
  })

  test('explains a missing container', () => {
    expect(() => new Sandpit('#nope', '2d')).toThrow(/could not find the container #nope/)
  })

  test('sizes the drawing buffer by the pixel ratio and draws in CSS pixels', () => {
    window.devicePixelRatio = 2
    sandpit = new Sandpit(sizedCanvas(300, 150), '2d')
    expect([sandpit.canvas.width, sandpit.canvas.height]).toEqual([600, 300])
    expect([sandpit.width, sandpit.height]).toEqual([300, 150])
    expect(fakeContext(sandpit).calls).toContainEqual(['setTransform', 2, 0, 0, 2, 0, 0])
    window.devicePixelRatio = 1
  })

  test('ignores the pixel ratio when retina is off', () => {
    window.devicePixelRatio = 2
    sandpit = new Sandpit(sizedCanvas(300, 150), '2d', { retina: false })
    expect(sandpit.canvas.width).toBe(300)
    window.devicePixelRatio = 1
  })
})

describe('loop', () => {
  test('runs setup once, then passes frame timing to loop', () => {
    sandpit = new Sandpit('#app', '2d')
    const setup = mock(() => {})
    const seen: unknown[] = []
    sandpit.setup = setup
    sandpit.loop = (frame) => seen.push(frame)
    sandpit.start()
    runFrame(1000)
    runFrame(1016)
    runFrame(1048)
    expect(setup).toHaveBeenCalledTimes(1)
    expect(seen).toEqual([
      { frame: 0, elapsed: 0, delta: 0 },
      { frame: 1, elapsed: 16, delta: 16 },
      { frame: 2, elapsed: 48, delta: 32 },
    ])
  })

  test('stops scheduling frames after stop', () => {
    sandpit = new Sandpit('#app', '2d')
    const loop = mock(() => {})
    sandpit.loop = loop
    sandpit.start()
    runFrame(0)
    sandpit.stop()
    runFrame(16)
    expect(loop).toHaveBeenCalledTimes(1)
  })

  test('pause stops the loop, and resume starts it without counting the paused time', () => {
    sandpit = new Sandpit('#app', '2d')
    const seen: unknown[] = []
    sandpit.loop = ({ elapsed, delta }) => seen.push([elapsed, delta])
    sandpit.start()
    runFrame(1000)
    runFrame(1016)
    sandpit.pause()
    expect(sandpit.paused).toBe(true)
    runFrame(1032)
    sandpit.resume()
    sandpit.resume()
    runFrame(5000)
    runFrame(5016)
    expect(seen).toEqual([[0, 0], [16, 16], [16, 0], [32, 16]])
  })

  test('pauses while the canvas is off screen, and keeps a pause() when it comes back', () => {
    sandpit = new Sandpit('#app', '2d')
    const loop = mock(() => {})
    sandpit.loop = loop
    sandpit.start()
    runFrame(0)
    setVisible(false)
    runFrame(16)
    expect(loop).toHaveBeenCalledTimes(1)
    setVisible(true)
    runFrame(32)
    expect(loop).toHaveBeenCalledTimes(2)

    sandpit.pause()
    setVisible(false)
    setVisible(true)
    runFrame(48)
    expect(loop).toHaveBeenCalledTimes(2)
    expect(sandpit.paused).toBe(true)
  })

  test('keeps running off screen with pauseOffscreen: false', () => {
    sandpit = new Sandpit('#app', '2d', { pauseOffscreen: false })
    const loop = mock(() => {})
    sandpit.loop = loop
    sandpit.start()
    setVisible(false)
    runFrame(0)
    runFrame(16)
    expect(loop).toHaveBeenCalledTimes(2)
    expect(sandpit.paused).toBe(false)
  })
})

describe('input', () => {
  test('reports touches relative to the canvas, with the previous position', () => {
    sandpit = new Sandpit(sizedCanvas(200, 200), '2d')
    const touch = mock((_event: PointerEvent) => {})
    sandpit.touch = touch
    sandpit.start()

    sandpit.canvas.dispatchEvent(pointer('pointerdown', { clientX: 60, clientY: 70, pressure: 0.8 }))
    expect(touch).toHaveBeenCalledTimes(1)
    expect(sandpit.input).toMatchObject({ x: 50, y: 50, pressed: true })
    expect(sandpit.input.touches[0]).toMatchObject({ x: 50, y: 50, previousX: 50, previousY: 50, force: 0.8 })

    sandpit.canvas.dispatchEvent(pointer('pointermove', { clientX: 70, clientY: 90 }))
    expect(sandpit.input.touches[0]).toMatchObject({ x: 60, y: 70, previousX: 50, previousY: 50, pressed: true })

    sandpit.canvas.dispatchEvent(pointer('pointerup', { clientX: 70, clientY: 90 }))
    expect(sandpit.input).toMatchObject({ x: undefined, y: undefined, pressed: false, touches: [] })
  })

  test('tracks several touches at once', () => {
    sandpit = new Sandpit(sizedCanvas(200, 200), '2d')
    sandpit.start()
    sandpit.canvas.dispatchEvent(pointer('pointerdown', { pointerId: 1, clientX: 10, clientY: 20 }))
    sandpit.canvas.dispatchEvent(pointer('pointerdown', { pointerId: 2, clientX: 110, clientY: 120 }))
    expect(sandpit.input.touches.map((touch) => touch.id)).toEqual([1, 2])
    sandpit.canvas.dispatchEvent(pointer('pointerup', { pointerId: 1 }))
    expect(sandpit.input.touches.map((touch) => touch.id)).toEqual([2])
    expect(sandpit.input.x).toBe(100)
  })

  test('keeps a mouse as a hover after release', () => {
    sandpit = new Sandpit(sizedCanvas(200, 200), '2d')
    sandpit.start()
    sandpit.canvas.dispatchEvent(pointer('pointerdown', { pointerType: 'mouse', clientX: 10, clientY: 20 }))
    sandpit.canvas.dispatchEvent(pointer('pointerup', { pointerType: 'mouse', clientX: 10, clientY: 20 }))
    expect(sandpit.input).toMatchObject({ x: 0, y: 0, pressed: false })
    sandpit.canvas.dispatchEvent(pointer('pointerleave', { pointerType: 'mouse' }))
    expect(sandpit.input.touches).toEqual([])
  })

  test('stop removes every listener', () => {
    sandpit = new Sandpit(sizedCanvas(200, 200), '2d')
    const touch = mock(() => {})
    sandpit.touch = touch
    sandpit.start()
    sandpit.stop()
    sandpit.canvas.dispatchEvent(pointer('pointerdown', { clientX: 10, clientY: 20 }))
    expect(touch).not.toHaveBeenCalled()
  })
})

describe('settings', () => {
  const definitions = {
    count: { value: 50, min: 1, max: 200, step: 1 },
    speed: 2,
    visible: true,
    tint: { value: '#ff00ff', color: true },
    shape: { value: ['circle', 'square'] },
    size: { value: { Small: 4, Large: 16 } },
    seed: { value: 'abc', sticky: true },
  } as const

  test('returns the defaults as a live object', () => {
    sandpit = new Sandpit('#app', '2d')
    const settings = sandpit.settings(definitions)
    expect({ ...settings }).toEqual({
      count: 50, speed: 2, visible: true, tint: '#ff00ff', shape: 'circle', size: 4, seed: 'abc',
    })
  })

  test('reads values from the URL as the right type', () => {
    window.history.replaceState(null, '', '/sketch?count=0&visible=false&shape=square&size=16&seed=xyz&speed=fast')
    sandpit = new Sandpit('#app', '2d')
    const settings = sandpit.settings(definitions)
    expect(settings.count).toBe(0)
    expect(settings.visible).toBe(false)
    expect(settings.shape).toBe('square')
    expect(settings.size).toBe(16)
    // sticky settings ignore the URL, and values that do not fit fall back to the default
    expect(settings.seed).toBe('abc')
    expect(settings.speed).toBe(2)
  })

  test('ignores the URL when queryable is off', () => {
    window.history.replaceState(null, '', '/sketch?count=7')
    sandpit = new Sandpit('#app', '2d', { queryable: false })
    expect(sandpit.settings(definitions).count).toBe(50)
  })

  test('writing a value updates the GUI, the URL, and calls change', async () => {
    sandpit = new Sandpit('#app', '2d')
    const change = mock((_name: string, _value: unknown) => {})
    sandpit.change = change
    const settings = sandpit.settings(definitions)
    await panelShown()

    settings.count = 120
    expect(settings.count).toBe(120)
    expect(change).toHaveBeenCalledWith('count', 120)
    const inputs = [...document.querySelectorAll<HTMLInputElement>('.tp-dfwv input')]
    expect(inputs.map((input) => input.value)).toContain('120')

    await sleep(200)
    const params = new URLSearchParams(window.location.search)
    expect(params.get('count')).toBe('120')
    expect(params.get('other')).toBe('keep')
  })

  test('reset restores the defaults and calls the reset hook', async () => {
    window.history.replaceState(null, '', '/sketch?count=9')
    sandpit = new Sandpit('#app', '2d')
    const reset = mock(() => {})
    sandpit.reset = reset
    const settings = sandpit.settings(definitions)
    expect(settings.count).toBe(9)
    await panelShown()

    const button = [...document.querySelectorAll<HTMLButtonElement>('.tp-dfwv button')]
      .find((element) => element.textContent?.trim() === 'reset')
    button?.click()
    expect(settings.count).toBe(50)
    expect(reset).toHaveBeenCalledTimes(1)
  })

  test('clearQueryString removes only the settings', async () => {
    sandpit = new Sandpit('#app', '2d')
    sandpit.settings(definitions)
    await sleep(200)
    sandpit.clearQueryString()
    expect(window.location.search).toBe('?other=keep')
  })

  test('stop removes the GUI', async () => {
    sandpit = new Sandpit('#app', '2d')
    sandpit.settings(definitions)
    await panelShown()
    sandpit.stop()
    expect(document.querySelector('.tp-dfwv')).toBeNull()
  })

  test('stop before the panel loads keeps it off the page', async () => {
    sandpit = new Sandpit('#app', '2d')
    sandpit.settings(definitions)
    sandpit.stop()
    await sleep(50)
    expect(document.querySelector('.tp-dfwv')).toBeNull()
  })

  test('without the panel, the values, the URL, and change still work', async () => {
    sandpit = new Sandpit('#app', '2d', { panel: false })
    const change = mock((_name: string, _value: unknown) => {})
    sandpit.change = change
    const settings = sandpit.settings(definitions)

    settings.count = 120
    settings.count = 120
    expect(change).toHaveBeenCalledTimes(1)
    expect(change).toHaveBeenCalledWith('count', 120)

    await sleep(200)
    expect(new URLSearchParams(window.location.search).get('count')).toBe('120')
    expect(document.querySelector('.tp-dfwv')).toBeNull()
  })
})

describe('save and record', () => {
  let downloads: string[] = []
  beforeEach(() => {
    downloads = []
    HTMLCanvasElement.prototype.toBlob = function (callback: BlobCallback, type?: string) {
      callback(new Blob(['pixels'], { type: type ?? 'image/png' }))
    }
    URL.createObjectURL = () => 'blob:sandpit'
    URL.revokeObjectURL = () => {}
    HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) { downloads.push(this.download) }
  })

  test('save captures the next frame right after loop draws it', async () => {
    sandpit = new Sandpit(sizedCanvas(100, 50), '2d')
    const order: string[] = []
    sandpit.loop = () => order.push('loop')
    const toBlob = HTMLCanvasElement.prototype.toBlob
    HTMLCanvasElement.prototype.toBlob = function (this: HTMLCanvasElement, ...args: Parameters<typeof toBlob>) {
      order.push('capture')
      toBlob.apply(this, args)
    }
    sandpit.start()
    const saved = sandpit.save('flow')
    expect(order).toEqual([])
    runFrame(0)
    await saved
    expect(order).toEqual(['loop', 'capture'])
    expect(downloads).toEqual(['flow.png'])
  })

  test('save works while paused, without running the loop', async () => {
    sandpit = new Sandpit(sizedCanvas(100, 50), '2d')
    const loop = mock(() => {})
    sandpit.loop = loop
    sandpit.start()
    runFrame(0)
    sandpit.pause()
    await sandpit.save('still')
    expect(downloads).toEqual(['still.png'])
    expect(loop).toHaveBeenCalledTimes(1)
  })

  test('a save that waits for the next frame finishes when the sketch pauses', async () => {
    sandpit = new Sandpit(sizedCanvas(100, 50), '2d')
    sandpit.loop = () => {}
    sandpit.start()
    runFrame(0)
    const saved = sandpit.save('waiting')
    sandpit.pause()
    await saved
    expect(downloads).toEqual(['waiting.png'])
  })

  test('a save that waits finishes when the canvas goes off screen', async () => {
    sandpit = new Sandpit(sizedCanvas(100, 50), '2d')
    sandpit.loop = () => {}
    sandpit.start()
    runFrame(0)
    const saved = sandpit.save('hidden')
    setVisible(false)
    await saved
    expect(downloads).toEqual(['hidden.png'])
  })

  test('record runs the loop on a fixed clock, then goes back to animation frames', async () => {
    sandpit = new Sandpit(sizedCanvas(100, 50), '2d')
    const timings: Array<[number, number, number]> = []
    sandpit.loop = ({ frame, elapsed, delta }) => timings.push([frame, elapsed, delta])
    sandpit.start()
    runFrame(1000)
    await sandpit.record({ format: 'gif', frames: 3, fps: 20, name: 'loop' })

    expect(timings).toEqual([[0, 0, 0], [1, 50, 50], [2, 100, 50], [3, 150, 50]])
    expect(downloads).toEqual(['loop.gif'])
    // The clock starts again from the recording, so elapsed does not jump
    runFrame(9000)
    runFrame(9016)
    expect(timings.slice(-2)).toEqual([[4, 150, 0], [5, 166, 16]])
  })

  test('record makes a GIF when the browser cannot encode video', async () => {
    // happy-dom has no WebCodecs, like a browser without H.264 encoding
    const warn = spyOn(console, 'warn').mockImplementation(() => {})
    sandpit = new Sandpit(sizedCanvas(100, 50), '2d')
    sandpit.start()
    await sandpit.record({ frames: 1 })
    expect(downloads).toEqual(['sandpit.gif'])
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/cannot encode H.264/))
    warn.mockRestore()
  })

  test('save rejects when stop() runs before the next frame', async () => {
    sandpit = new Sandpit(sizedCanvas(100, 50), '2d')
    sandpit.start()
    const saved = sandpit.save()
    sandpit.stop()
    await expect(saved).rejects.toThrow(/before the next frame/)
    expect(downloads).toEqual([])
  })

  test('record rejects when stop() runs before it finishes', async () => {
    sandpit = new Sandpit(sizedCanvas(100, 50), '2d')
    const instance = sandpit
    instance.loop = ({ frame }) => { if (frame === 1) instance.stop() }
    instance.start()
    await expect(instance.record({ format: 'gif', frames: 5 })).rejects.toThrow(/before the recording finished/)
    expect(downloads).toEqual([])
  })

  test('record cancels the encoder when it fails, and keeps the first error', async () => {
    const cancel = mock(async () => { throw new Error('cancel failed') })
    const createEncoder = spyOn(recorder, 'createEncoder').mockImplementation(async () => ({
      format: 'mp4',
      add: async () => {},
      finish: async () => { throw new Error('finish failed') },
      cancel,
    }))
    const warn = spyOn(console, 'warn').mockImplementation(() => {})
    sandpit = new Sandpit(sizedCanvas(100, 50), '2d')
    sandpit.start()
    await expect(sandpit.record({ frames: 2 })).rejects.toThrow('finish failed')
    expect(cancel).toHaveBeenCalledTimes(1)
    expect(warn).toHaveBeenCalledWith('Sandpit: could not cancel the encoder.', expect.any(Error))
    expect(downloads).toEqual([])
    createEncoder.mockRestore()
    warn.mockRestore()
  })

  test('record refuses a second recording at the same time', async () => {
    sandpit = new Sandpit(sizedCanvas(100, 50), '2d')
    sandpit.start()
    const first = sandpit.record({ format: 'gif', frames: 2 })
    await expect(sandpit.record()).rejects.toThrow(/already running/)
    await first
  })
})

describe('drawing helpers', () => {
  test('fill and clear cover the whole buffer, whatever the transform', () => {
    window.devicePixelRatio = 2
    sandpit = new Sandpit(sizedCanvas(100, 50), '2d')
    const context = fakeContext(sandpit)
    context.calls = []
    sandpit.fill('#000')
    sandpit.clear()
    expect(context.calls).toEqual([
      ['save'], ['resetTransform'], ['fillRect', 0, 0, 200, 100], ['restore'],
      ['save'], ['resetTransform'], ['clearRect', 0, 0, 200, 100], ['restore'],
    ])
    window.devicePixelRatio = 1
  })

  test('random gives the same sequence for the same seed', () => {
    sandpit = new Sandpit('#app', '2d')
    const a = sandpit.random('sandpit')
    const b = sandpit.random('sandpit')
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })
})
