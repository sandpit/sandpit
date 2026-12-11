import type { Pane } from 'tweakpane'

type Primitive = number | string | boolean

export interface SettingOptions {
  min?: number
  max?: number
  step?: number
  /** Shows a color picker. The value must be a CSS color string, like '#ff00ff'. */
  color?: boolean
  /** Ignores the value in the URL, and always starts from the default. */
  sticky?: boolean
  /** Set to `false` to show the setting in the GUI without letting people change it. */
  editable?: boolean
}

/**
 * A setting is a plain value (`speed: 2`), or an object with a `value` and options.
 * An array or object `value` makes a dropdown; the first item is the default.
 */
export type SettingDefinition =
  | Primitive
  | ({ value: Primitive | readonly Primitive[] | Readonly<Record<string, Primitive>> } & SettingOptions)

export type SettingsDefinitions = Readonly<Record<string, SettingDefinition>>

type Widen<T> = T extends number ? number : T extends string ? string : T extends boolean ? boolean : T

/** The type you read back for one setting definition. */
export type SettingValue<D> =
  D extends { value: readonly (infer U)[] } ? U
    : D extends { value: infer V } ? (V extends Primitive ? Widen<V> : V[keyof V])
      : Widen<D>

/** The live settings object: read it in your sketch, and write to it to update the GUI. */
export type Settings<D extends SettingsDefinitions> = { -readonly [K in keyof D]: SettingValue<D[K]> }

export interface SettingsControls {
  /** Show a button that clears the canvas. Defaults to `true`. */
  clear?: boolean
  /** Show a button that restores every default. Defaults to `true`. */
  reset?: boolean
  /** Show a button that downloads the canvas as a PNG. Defaults to `true`. */
  save?: boolean
  /** Show a button that records an MP4 with the default options of `record()`. Defaults to `false`. */
  record?: boolean
}

interface Setting {
  name: string
  defaultValue: Primitive
  /** Dropdown values, when the setting is a dropdown. */
  choices?: readonly Primitive[] | Readonly<Record<string, Primitive>>
  options: SettingOptions
}

export function normalize (name: string, definition: SettingDefinition): Setting {
  if (typeof definition !== 'object') return { name, defaultValue: definition, options: {} }
  const { value, ...options } = definition
  if (typeof value !== 'object') return { name, defaultValue: value, options }
  const choices = Array.isArray(value) ? value : Object.values(value)
  const first = choices[0]
  if (first === undefined) throw new Error(`Sandpit: the setting "${name}" needs at least one option`)
  return { name, defaultValue: first, choices: value, options }
}

/**
 * Reads a URL parameter as the type of the setting, so `?count=0` is the number 0.
 * Returns `undefined` when the parameter does not fit the setting.
 */
export function parseParam (setting: Setting, param: string): Primitive | undefined {
  if (setting.choices) {
    const values = Array.isArray(setting.choices) ? setting.choices : Object.values(setting.choices)
    return values.find((choice) => String(choice) === param)
  }
  switch (typeof setting.defaultValue) {
    case 'number': {
      const number = Number(param)
      return param.trim() !== '' && Number.isFinite(number) ? number : undefined
    }
    case 'boolean':
      return param === 'true' ? true : param === 'false' ? false : undefined
    default:
      return param
  }
}

interface CreateSettingsOptions {
  queryable: boolean
  panel: boolean
  controls: SettingsControls
  onChange: (name: string, value: unknown) => void
  onClear: () => void
  onSave: () => Promise<void>
  onRecord: () => Promise<void>
  onReset: () => void
}

export interface SettingsPanel {
  values: Record<string, unknown>
  /** Removes the setting names from the URL, and keeps other parameters. */
  clearQueryString: () => void
  destroy: () => void
}

/** Browsers limit how often a page can write to history, so wait for changes to settle. */
const URL_WRITE_DELAY = 150

/** How long a button shows that its task failed. */
const FAILURE_DELAY = 2500

export function createSettings (definitions: SettingsDefinitions, options: CreateSettingsOptions): SettingsPanel {
  const settings = Object.entries(definitions).map(([name, definition]) => normalize(name, definition))
  const params = new URLSearchParams(window.location.search)

  // Tweakpane writes to this object, and the proxy below reads from it
  const values: Record<string, Primitive> = {}
  for (const setting of settings) {
    const param = params.get(setting.name)
    const fromUrl = options.queryable && !setting.options.sticky && param !== null
      ? parseParam(setting, param)
      : undefined
    values[setting.name] = fromUrl ?? setting.defaultValue
  }

  let urlTimer: ReturnType<typeof setTimeout> | undefined
  const writeUrl = (): void => {
    if (!options.queryable) return
    clearTimeout(urlTimer)
    urlTimer = setTimeout(() => {
      const url = new URL(window.location.href)
      for (const [name, value] of Object.entries(values)) url.searchParams.set(name, String(value))
      window.history.replaceState(window.history.state, '', url)
    }, URL_WRITE_DELAY)
  }

  const names = new Set(settings.map((setting) => setting.name))
  // Each setting's refresh, which shows a value written in code and fires change
  const refreshers = new Map<string, () => void>()
  let shownPane: Pane | undefined
  let destroyed = false

  const buildPane = (tweakpane: typeof import('tweakpane')): Pane => {
    // Keep small screens clear for the sketch
    const pane = new tweakpane.Pane({ title: 'Settings', expanded: window.innerWidth > 767 })
    for (const setting of settings) {
      const { name, choices, options: { color, min, max, step, editable } } = setting
      const binding = pane.addBinding(values, name, color
        ? { view: 'color' }
        : choices
          ? {
              options: Array.isArray(choices)
                ? choices.map((choice) => ({ text: String(choice), value: choice }))
                : choices,
            }
          : { ...(min === undefined ? {} : { min }), ...(max === undefined ? {} : { max }), ...(step === undefined ? {} : { step }) })
      if (editable === false) binding.disabled = true
      binding.on('change', ({ value }) => {
        writeUrl()
        options.onChange(name, value)
      })
      refreshers.set(name, () => binding.refresh())
    }

    if (options.controls.clear !== false) pane.addButton({ title: 'clear' }).on('click', options.onClear)
    // Runs a button's task. While it runs, the button is disabled and says so. If the
    // task fails, the button says so for a moment, so a failure does not look like success.
    const addTaskButton = (idle: string, busy: string, task: () => Promise<void>): void => {
      const button = pane.addButton({ title: idle })
      button.on('click', () => {
        button.disabled = true
        button.title = busy
        task().then(() => {
          button.disabled = false
          button.title = idle
        }, (error: unknown) => {
          console.error(error)
          button.title = 'failed, see console'
          setTimeout(() => {
            button.disabled = false
            button.title = idle
          }, FAILURE_DELAY)
        })
      })
    }
    if (options.controls.save !== false) addTaskButton('save png', 'saving…', options.onSave)
    if (options.controls.record === true) addTaskButton('record', 'recording…', options.onRecord)
    if (options.controls.reset !== false) {
      pane.addButton({ title: 'reset' }).on('click', () => {
        for (const setting of settings) values[setting.name] = setting.defaultValue
        // refresh() shows the defaults and fires change for each value that moved
        pane.refresh()
        options.onReset()
      })
    }
    return pane
  }

  // Tweakpane is most of the bundle size, so load it only when the sketch shows the panel.
  // Bundlers put it in a separate chunk. The values work at once, before the panel shows.
  if (options.panel) {
    import('tweakpane')
      .then((tweakpane) => { if (!destroyed) shownPane = buildPane(tweakpane) })
      .catch((error: unknown) => console.error('Sandpit: could not load the settings panel.', error))
  }

  writeUrl()

  const proxy = new Proxy(values, {
    set (target, name, value) {
      const changed = Reflect.get(target, name) !== value
      Reflect.set(target, name, value)
      if (typeof name !== 'string' || !names.has(name) || !changed) return true
      const refresh = refreshers.get(name)
      // With a panel, refresh() shows the new value and fires change, which writes the URL
      if (refresh) refresh()
      else {
        writeUrl()
        options.onChange(name, value)
      }
      return true
    },
  })

  return {
    values: proxy,
    clearQueryString: () => {
      clearTimeout(urlTimer)
      const url = new URL(window.location.href)
      for (const setting of settings) url.searchParams.delete(setting.name)
      window.history.replaceState(window.history.state, '', url)
    },
    destroy: () => {
      destroyed = true
      clearTimeout(urlTimer)
      shownPane?.dispose()
    },
  }
}
