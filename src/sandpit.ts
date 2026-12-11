import seedrandom from 'seedrandom'
import Stats from 'stats.js'

import * as Mathematics from './math'
import type { Random } from './math'
import {
  createSettings,
  type Settings,
  type SettingsControls,
  type SettingsDefinitions,
  type SettingsPanel,
} from './settings'
import { Vector } from './vector'

export type ContextType = '2d' | 'webgl' | 'webgl2'

export type ContextFor<T extends ContextType> =
  T extends 'webgl2' ? WebGL2RenderingContext
    : T extends 'webgl' ? WebGLRenderingContext
      : CanvasRenderingContext2D

type Surface =
  | { kind: '2d', context: CanvasRenderingContext2D }
  | { kind: 'webgl', context: WebGLRenderingContext | WebGL2RenderingContext }

function createSurface (canvas: HTMLCanvasElement, type: ContextType): Surface | undefined {
  if (type === '2d') {
    const context = canvas.getContext('2d')
    return context ? { kind: '2d', context } : undefined
  }
  const context = type === 'webgl2' ? canvas.getContext('webgl2') : canvas.getContext('webgl')
  return context ? { kind: 'webgl', context } : undefined
}

export interface SandpitOptions {
  /** Draw at the device pixel ratio, so lines stay sharp on high-DPI screens. Defaults to `true`. */
  retina?: boolean
  /** Keep settings in the URL, so you can share a sketch by copying the link. Defaults to `true`. */
  queryable?: boolean
  /** Show a frame rate meter. Defaults to `false`. */
  stats?: boolean
  /**
   * Show the settings panel. Defaults to `true`. With `false`, `settings()` still returns
   * the values and reads the URL, and Sandpit does not load Tweakpane.
   */
  panel?: boolean
}

/** Timing for one frame, passed to `loop`. */
export interface Frame {
  /** How many frames have run, starting at 0. */
  frame: number
  /** Milliseconds since the first frame. */
  elapsed: number
  /** Milliseconds since the previous frame. Use it to keep motion the same at any frame rate. */
  delta: number
}

/** One pointer (mouse, finger, or pen), in CSS pixels relative to the canvas. */
export interface Touch {
  id: number
  type: string
  x: number
  y: number
  previousX: number
  previousY: number
  /** Pressure from 0 to 1. A mouse reports 0.5 while a button is down. */
  force: number
  pressed: boolean
}

export interface Orientation {
  /** Rotation around the z axis, 0 to 360. */
  alpha: number
  /** Front-to-back tilt, -180 to 180. */
  beta: number
  /** Left-to-right tilt, -90 to 90. */
  gamma: number
}

export interface Input {
  /** The first pointer's position, or `undefined` when there is no pointer. */
  x: number | undefined
  y: number | undefined
  /** `true` while any pointer is pressed. */
  pressed: boolean
  /** `true` while a mouse is over the canvas. */
  inFrame: boolean
  touches: Touch[]
  /** Set after `enableOrientation()` succeeds and the device reports a reading. */
  orientation: Orientation | undefined
}

/**
 * A playground for creative coding. Make one, define your hooks, then call `start()`.
 */
export class Sandpit<T extends ContextType = '2d'> {
  static readonly CANVAS: '2d' = '2d'
  static readonly WEBGL: 'webgl' = 'webgl'
  static readonly WEBGL2: 'webgl2' = 'webgl2'
  static readonly Vector: typeof Vector = Vector
  static readonly Mathematics: typeof Mathematics = Mathematics

  readonly canvas: HTMLCanvasElement
  readonly type: T
  readonly input: Input = {
    x: undefined,
    y: undefined,
    pressed: false,
    inFrame: false,
    touches: [],
    orientation: undefined,
  }

  /** Clear the canvas before each frame. */
  autoClear = false
  /** Log setting changes and other details to the console. */
  debug = false

  /** Runs once, after `start()` and before the first frame. */
  setup?: () => void
  /** Runs every frame. */
  loop?: (frame: Frame) => void
  /** Runs after the canvas changes size. Changing size clears the canvas. */
  resize?: (size: { width: number, height: number }) => void
  /** Runs when a pointer goes down on the canvas. */
  touch?: (event: PointerEvent) => void
  /** Runs when a pointer moves over the canvas. */
  move?: (event: PointerEvent) => void
  /** Runs when a pointer goes up or is cancelled. */
  release?: (event: PointerEvent) => void
  /** Runs when a setting changes, from the GUI or from code. */
  change?: (name: string, value: unknown) => void
  /** Runs after the reset button restores the defaults. */
  reset?: () => void
  /** Runs when the device orientation changes. See `enableOrientation()`. */
  orientation?: (orientation: Orientation) => void

  private readonly surface: Surface
  private readonly retina: boolean
  private readonly queryable: boolean
  private readonly showPanel: boolean
  private readonly ownsCanvas: boolean
  // Aborting removes every listener Sandpit adds
  private readonly listeners = new AbortController()
  private readonly pointers = new Map<number, Touch>()
  private resizeObserver: ResizeObserver | undefined
  private panel: SettingsPanel | undefined
  private stats: Stats | undefined
  private animationFrame = 0
  private size = { width: 0, height: 0, ratio: 0 }
  private state: 'ready' | 'running' | 'stopped' = 'ready'
  private frameCount = 0
  private firstTime: number | undefined
  private previousTime: number | undefined

  /**
   * @param container - A selector or element. If it is a canvas, Sandpit draws on it;
   * otherwise Sandpit adds a canvas that fills the element.
   * @param type - '2d', 'webgl', or 'webgl2'.
   */
  constructor (container: string | HTMLElement, type: T, options: SandpitOptions = {}) {
    const element = typeof container === 'string' ? document.querySelector(container) : container
    if (!(element instanceof HTMLElement)) {
      throw new Error(`Sandpit: could not find the container ${String(container)}. Pass a selector like '#app', or an element.`)
    }
    if (type !== '2d' && type !== 'webgl' && type !== 'webgl2') {
      throw new Error(`Sandpit: unknown context type ${String(type)}. Use '2d', 'webgl', or 'webgl2'.`)
    }

    this.ownsCanvas = !(element instanceof HTMLCanvasElement)
    if (element instanceof HTMLCanvasElement) {
      this.canvas = element
    } else {
      this.canvas = document.createElement('canvas')
      this.canvas.style.display = 'block'
      this.canvas.style.width = '100%'
      this.canvas.style.height = '100%'
      element.appendChild(this.canvas)
    }
    // Stop the browser from scrolling or zooming when people draw with touch
    this.canvas.style.touchAction = 'none'

    const surface = createSurface(this.canvas, type)
    if (!surface) {
      if (this.ownsCanvas) this.canvas.remove()
      throw new Error(`Sandpit: this browser does not support a '${type}' canvas.`)
    }
    this.surface = surface
    this.type = type
    this.retina = options.retina ?? true
    this.queryable = options.queryable ?? true
    this.showPanel = options.panel ?? true

    if (options.stats) {
      this.stats = new Stats()
      document.body.appendChild(this.stats.dom)
    }

    this.resizeCanvas()
  }

  /** The rendering context for the type you chose: 2d, WebGL, or WebGL2. */
  get context (): ContextFor<T> {
    // createSurface made this context from `type`, but TypeScript cannot follow that through T
    return this.surface.context as ContextFor<T>
  }

  /** The canvas width in CSS pixels. */
  get width (): number {
    return this.canvas.clientWidth
  }

  /** The canvas height in CSS pixels. */
  get height (): number {
    return this.canvas.clientHeight
  }

  /** How many frames have run. */
  get frame (): number {
    return this.frameCount
  }

  /**
   * Defines settings, adds a GUI for them, and returns a live object of their values.
   * Read from the object in your sketch; write to it to update the GUI and URL.
   * Calling this again replaces the GUI.
   */
  settings<const D extends SettingsDefinitions> (definitions: D, controls: SettingsControls = {}): Settings<D> {
    this.panel?.destroy()
    const panel = createSettings(definitions, {
      queryable: this.queryable,
      panel: this.showPanel,
      controls,
      onChange: (name, value) => {
        this.log(`${name} changed to ${String(value)}`)
        this.change?.(name, value)
      },
      onClear: () => this.clear(),
      onReset: () => this.reset?.(),
    })
    this.panel = panel
    // The panel builds the values from the definitions, so the keys and types match D
    return panel.values as Settings<D>
  }

  /** Removes the settings from the URL. */
  clearQueryString (): void {
    this.panel?.clearQueryString()
  }

  /** Clears the whole canvas to transparent. */
  clear (): void {
    const { kind, context } = this.surface
    if (kind === '2d') {
      context.save()
      context.resetTransform()
      context.clearRect(0, 0, this.canvas.width, this.canvas.height)
      context.restore()
    } else {
      context.clearColor(0, 0, 0, 0)
      context.clear(context.COLOR_BUFFER_BIT | context.DEPTH_BUFFER_BIT)
    }
  }

  /** Fills the whole canvas with a CSS color, like '#000' or 'oklch(70% 0.1 200)'. 2D only. */
  fill (color: string): void {
    const { kind, context } = this.surface
    if (kind !== '2d') {
      console.warn('Sandpit: fill() only works on a 2d canvas. Use gl.clearColor() for WebGL.')
      return
    }
    context.save()
    context.resetTransform()
    context.fillStyle = color
    context.fillRect(0, 0, this.canvas.width, this.canvas.height)
    context.restore()
  }

  /** Returns a random number function that gives the same sequence for the same seed. */
  random (seed = '123456'): Random {
    return seedrandom(seed)
  }

  /**
   * Starts listening to device orientation. On iOS this asks for permission, so call it
   * from a tap or click handler. Resolves to `true` if orientation is available.
   */
  async enableOrientation (): Promise<boolean> {
    const OrientationEvent = window.DeviceOrientationEvent
    if (!OrientationEvent) return false
    // Only iOS has requestPermission, and it is not in the DOM types
    if ('requestPermission' in OrientationEvent && typeof OrientationEvent.requestPermission === 'function') {
      const permission: unknown = await OrientationEvent.requestPermission()
      if (permission !== 'granted') return false
    }
    window.addEventListener('deviceorientation', (event) => {
      const orientation = { alpha: event.alpha ?? 0, beta: event.beta ?? 0, gamma: event.gamma ?? 0 }
      this.input.orientation = orientation
      this.orientation?.(orientation)
    }, { signal: this.listeners.signal })
    return true
  }

  /** Starts the input listeners, runs `setup`, and starts the loop. */
  start (): void {
    if (this.state !== 'ready') {
      console.warn(`Sandpit: start() only works once. ${this.state === 'stopped' ? 'Make a new Sandpit after stop().' : ''}`)
      return
    }
    this.state = 'running'
    this.listen()
    this.resizeObserver = new ResizeObserver(() => this.resizeCanvas())
    this.resizeObserver.observe(this.canvas)
    this.watchPixelRatio()
    this.setup?.()
    if (!this.loop) this.log('There is no loop, so Sandpit draws one frame of nothing. Define sandpit.loop to animate.')
    this.animationFrame = requestAnimationFrame(this.tick)
  }

  /**
   * Stops the loop and removes everything Sandpit added: listeners, the GUI, the stats
   * meter, and the canvas (unless you passed your own). Safe to call more than once.
   */
  stop (): void {
    if (this.state === 'stopped') return
    this.state = 'stopped'
    cancelAnimationFrame(this.animationFrame)
    this.listeners.abort()
    this.resizeObserver?.disconnect()
    this.panel?.destroy()
    this.stats?.dom.remove()
    if (this.ownsCanvas) this.canvas.remove()
  }

  private tick = (now: number): void => {
    this.stats?.begin()
    this.firstTime ??= now
    const delta = this.previousTime === undefined ? 0 : now - this.previousTime
    this.previousTime = now
    if (this.autoClear) this.clear()
    this.loop?.({ frame: this.frameCount, elapsed: now - this.firstTime, delta })
    this.frameCount++
    this.stats?.end()
    if (this.state === 'running') this.animationFrame = requestAnimationFrame(this.tick)
  }

  /** Matches the drawing buffer to the canvas size and pixel ratio. */
  private resizeCanvas (): void {
    const width = this.canvas.clientWidth
    const height = this.canvas.clientHeight
    const ratio = this.retina ? window.devicePixelRatio || 1 : 1
    // Setting the canvas size clears it, so skip when nothing changed
    if (width === this.size.width && height === this.size.height && ratio === this.size.ratio) return
    this.size = { width, height, ratio }

    this.canvas.width = Math.round(width * ratio)
    this.canvas.height = Math.round(height * ratio)
    const { kind, context } = this.surface
    if (kind === '2d') {
      // Draw in CSS pixels, whatever the pixel ratio
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
    } else {
      context.viewport(0, 0, context.drawingBufferWidth, context.drawingBufferHeight)
    }
    if (this.state === 'running') this.resize?.({ width, height })
  }

  /** Resizes when the window moves to a screen with a different pixel ratio. */
  private watchPixelRatio (): void {
    if (!this.retina || typeof window.matchMedia !== 'function') return
    window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener('change', () => {
      this.resizeCanvas()
      this.watchPixelRatio()
    }, { once: true, signal: this.listeners.signal })
  }

  private listen (): void {
    const options = { signal: this.listeners.signal }
    this.canvas.addEventListener('pointerdown', (event) => {
      // Touch and pen capture automatically; capture the mouse too, so drags keep
      // reporting when they leave the canvas
      if (event.pointerType === 'mouse' && this.canvas.setPointerCapture) {
        this.canvas.setPointerCapture(event.pointerId)
      }
      this.updatePointer(event, true)
      this.touch?.(event)
    }, options)
    this.canvas.addEventListener('pointermove', (event) => {
      this.updatePointer(event, this.pointers.get(event.pointerId)?.pressed ?? false)
      this.move?.(event)
    }, options)
    const end = (event: PointerEvent): void => {
      // A mouse stays over the canvas after a click, so keep it as a hover
      if (event.pointerType === 'mouse' && event.type === 'pointerup') this.updatePointer(event, false)
      else this.removePointer(event.pointerId)
      this.release?.(event)
    }
    this.canvas.addEventListener('pointerup', end, options)
    this.canvas.addEventListener('pointercancel', end, options)
    this.canvas.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') this.input.inFrame = true
    }, options)
    this.canvas.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'mouse') return
      this.input.inFrame = false
      if (!this.pointers.get(event.pointerId)?.pressed) this.removePointer(event.pointerId)
    }, options)
  }

  private updatePointer (event: PointerEvent, pressed: boolean): void {
    const rect = this.canvas.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const previous = this.pointers.get(event.pointerId)
    this.pointers.set(event.pointerId, {
      id: event.pointerId,
      type: event.pointerType,
      x,
      y,
      previousX: previous?.x ?? x,
      previousY: previous?.y ?? y,
      force: event.pressure,
      pressed,
    })
    this.syncInput()
  }

  private removePointer (id: number): void {
    this.pointers.delete(id)
    this.syncInput()
  }

  private syncInput (): void {
    const touches = [...this.pointers.values()]
    this.input.touches = touches
    this.input.x = touches[0]?.x
    this.input.y = touches[0]?.y
    this.input.pressed = touches.some((touch) => touch.pressed)
  }

  private log (message: string): void {
    if (this.debug) console.info(`Sandpit: ${message}`)
  }
}
