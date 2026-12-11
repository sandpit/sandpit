import { GlobalRegistrator } from '@happy-dom/global-registrator'

GlobalRegistrator.register({ url: 'http://localhost/sketch?other=keep' })

// happy-dom has no canvas rendering, so record 2d calls on a small fake context.
// Sandpit only needs the methods below, and Tweakpane's color picker reads and writes pixels.
export interface FakeContext2D {
  calls: Array<[string, ...unknown[]]>
  fillStyle: string
}

HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string) {
  if (type !== '2d') return null
  const record = (name: string) => (...args: unknown[]) => { context.calls.push([name, ...args]) }
  const context = {
    canvas: this,
    calls: [] as FakeContext2D['calls'],
    fillStyle: '',
    save: record('save'),
    restore: record('restore'),
    resetTransform: record('resetTransform'),
    setTransform: record('setTransform'),
    clearRect: record('clearRect'),
    fillRect: record('fillRect'),
    getImageData: (_x: number, _y: number, width: number, height: number) =>
      ({ data: new Uint8ClampedArray(width * height * 4), width, height }),
    putImageData: record('putImageData'),
    drawImage: record('drawImage'),
  }
  return context
} as HTMLCanvasElement['getContext']
