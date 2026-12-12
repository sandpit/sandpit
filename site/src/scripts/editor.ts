import { javascript } from '@codemirror/lang-javascript'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { EditorView } from '@codemirror/view'
import { tags } from '@lezer/highlight'
import { pierreDark } from '@pierre/highlights'
import { basicSetup } from 'codemirror'
import { transform } from 'sucrase'
import { messageFrom } from './runner'

const RUN_DELAY = 300
const HASH_KEY = 'code'
const STEP_KEY = 'step'
const COLLAPSED_KEY = 'sandpit:steps-collapsed'
/** The most code a share link can hold. A small link can expand to a huge string. */
const MAX_SHARED_BYTES = 256 * 1024

const layout = document.querySelector<HTMLElement>('.editor')
const input = document.querySelector<HTMLElement>('.editor-input')
const stage = document.querySelector<HTMLElement>('.editor-sketch')
const status = document.querySelector<HTMLOutputElement>('.editor-status')
const { code: pageCode, storageKey: pageKey, steps } = readData()

interface Step { title: string, html: string, code?: string }

function stringField (data: unknown, key: string): string | undefined {
  const value: unknown = typeof data === 'object' && data !== null ? Reflect.get(data, key) : undefined
  return typeof value === 'string' ? value : undefined
}

/** Reads the code, storage key, and steps that the page put in a JSON script tag. */
function readData (): { code: string, storageKey: string, steps: Step[] } {
  const data: unknown = JSON.parse(document.getElementById('editor-data')?.textContent ?? '{}')
  const code = stringField(data, 'code')
  const storageKey = stringField(data, 'storageKey')
  if (code === undefined || storageKey === undefined) throw new Error('The editor needs "code" and "storageKey" strings')
  const list: unknown = typeof data === 'object' && data !== null ? Reflect.get(data, 'steps') : undefined
  const steps = Array.isArray(list)
    ? list.flatMap((item: unknown): Step[] => {
      const title = stringField(item, 'title')
      const html = stringField(item, 'html')
      const stepCode = stringField(item, 'code')
      if (title === undefined || html === undefined) return []
      return [stepCode === undefined ? { title, html } : { title, html, code: stepCode }]
    })
    : []
  return { code, storageKey, steps }
}

// The playground's steps each have code, and each step keeps its own edits.
// A sketch's notes have no code, so the sketch stays in the editor as you read.
let stepIndex = 0
const stepsHaveCode = steps.some((step) => step.code !== undefined)
const originalCode = (): string => steps[stepIndex]?.code ?? pageCode
const storageKey = (): string => (stepsHaveCode ? `${pageKey}:${stepIndex + 1}` : pageKey)

// Before steps, the playground saved one file under the page key. Keep it as step 1.
const unsorted = stepsHaveCode ? localStorage.getItem(pageKey) : null
if (unsorted !== null) {
  if (localStorage.getItem(`${pageKey}:1`) === null) localStorage.setItem(`${pageKey}:1`, unsorted)
  localStorage.removeItem(pageKey)
}

/** Puts the step, and shared code if any, in the URL hash. */
function writeHash (code?: string): void {
  const params = new URLSearchParams()
  if (steps.length > 1) params.set(STEP_KEY, String(stepIndex + 1))
  if (code !== undefined) params.set(HASH_KEY, code)
  const hash = params.toString()
  history.replaceState(history.state, '', hash ? `#${hash}` : location.pathname + location.search)
}

/** Shows a step's notes, and updates the step buttons. */
function showStep (index: number): void {
  stepIndex = Math.min(Math.max(index, 0), Math.max(steps.length - 1, 0))
  const step = steps[stepIndex]
  if (!step) return
  const title = document.querySelector('.editor-step-title')
  const body = document.querySelector('.editor-step-body')
  if (title) title.innerHTML = step.title
  if (body) {
    body.innerHTML = step.html
    body.scrollTop = 0
  }
  const count = document.querySelector('.editor-step-count')
  if (count) count.textContent = `${stepIndex + 1} / ${steps.length}`
  const previous = document.querySelector<HTMLButtonElement>('[data-action="previous-step"]')
  const next = document.querySelector<HTMLButtonElement>('[data-action="next-step"]')
  if (previous) previous.disabled = stepIndex === 0
  if (next) next.disabled = stepIndex === steps.length - 1
}

function showStatus (text: string, isError = false): void {
  if (!status) return
  status.textContent = text
  status.toggleAttribute('data-error', isError)
}

// Shared code travels in the URL hash, compressed, so it never reaches a server
async function encode (code: string): Promise<string> {
  const stream = new Blob([code]).stream().pipeThrough(new CompressionStream('deflate-raw'))
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer())
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

async function decode (text: string): Promise<string> {
  const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'))
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  const decoder = new TextDecoder()
  let size = 0
  let code = ''
  for await (const chunk of stream) {
    size += chunk.byteLength
    if (size > MAX_SHARED_BYTES) throw new Error('The shared code is too large.')
    code += decoder.decode(chunk, { stream: true })
  }
  return code + decoder.decode()
}

/** The code from a share link, then the code saved in this browser, then the original. */
async function startingCode (): Promise<string> {
  const params = new URLSearchParams(location.hash.slice(1))
  const step = Number(params.get(STEP_KEY))
  if (Number.isInteger(step) && step > 0) showStep(step - 1)
  const shared = params.get(HASH_KEY)
  if (shared) {
    try {
      return await decode(shared)
    } catch {
      showStatus('The link has code that could not be read, so the editor shows the original.', true)
    }
  }
  return localStorage.getItem(storageKey()) ?? originalCode()
}

// Each run gets a number, so a slow run cannot replace a newer one
let latestRun = 0
let current: { frame: HTMLIFrameElement, remove: () => void } | undefined

/**
 * Runs code in a new sandboxed iframe behind the current one. The new iframe replaces
 * the current one only when the code starts without an error, so a typo does not stop
 * the sketch.
 */
function run (code: string): void {
  const runNumber = ++latestRun
  let compiled: string
  try {
    compiled = transform(code, { transforms: ['typescript', 'imports'] }).code
  } catch (error) {
    showStatus(error instanceof Error ? error.message : String(error), true)
    return
  }

  const frame = document.createElement('iframe')
  frame.title = 'Sketch'
  // No allow-same-origin: code from a shared link cannot reach this site's storage
  frame.sandbox.add('allow-scripts', 'allow-downloads')
  frame.dataset.pending = ''
  frame.src = '/run/'

  const onMessage = (event: MessageEvent): void => {
    if (event.source !== frame.contentWindow) return
    const message = messageFrom(event.data)
    if (!message) return
    if (runNumber !== latestRun && frame !== current?.frame) {
      // A newer run started, so drop this one
      remove()
      return
    }
    if (frame === current?.frame) {
      // The running sketch threw later, for example in loop, so it keeps its place
      if (message.type === 'failed' || message.type === 'error') showStatus(message.message, true)
    } else if (message.type === 'ready') {
      frame.contentWindow?.postMessage({ type: 'run', code: compiled }, '*')
    } else if (message.type === 'ran') {
      current?.remove()
      current = { frame, remove }
      delete frame.dataset.pending
      showStatus('running')
    } else if (message.type === 'failed') {
      remove()
      showStatus(message.message, true)
    }
  }
  const remove = (): void => {
    window.removeEventListener('message', onMessage)
    frame.remove()
  }
  window.addEventListener('message', onMessage)
  stage?.append(frame)
}

const theme = EditorView.theme({
  '&': { height: '100%', backgroundColor: 'transparent', color: pierreDark.style['editor.foreground'] ?? '#fafafa', fontSize: '13px' },
  '.cm-scroller': { fontFamily: 'var(--mono)', lineHeight: '1.7' },
  '.cm-content': { padding: '16px 0', caretColor: '#ffffff' },
  '.cm-line': { padding: '0 clamp(16px, 3vw, 32px) 0 8px' },
  '.cm-gutters': { backgroundColor: 'transparent', border: 'none', color: '#4a4a4a' },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'rgb(255 255 255 / 0.03)' },
  '&.cm-focused': { outline: 'none' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': { backgroundColor: '#2e2e2e' },
  '.cm-cursor': { borderLeftColor: '#ffffff' },
  '.cm-matchingBracket': { backgroundColor: 'transparent', outline: '1px solid #4a4a4a' },
  '.cm-tooltip': { backgroundColor: '#141414', border: '1px solid #2e2e2e' },
}, { dark: true })

/** A token color from Pierre's dark theme, which the docs show when you hover a code block. */
function pierre (scope: string): string {
  const value = pierreDark.style.syntax?.[scope]
  const color = typeof value === 'string' ? value : value?.color
  if (!color) throw new Error(`Pierre's theme has no color for "${scope}"`)
  return color
}

// The same colors as the code blocks in the docs, mapped from CodeMirror's tokens to Pierre's
const highlight = HighlightStyle.define([
  { tag: tags.comment, color: pierre('comment') },
  { tag: [tags.string, tags.special(tags.string)], color: pierre('string') },
  { tag: tags.regexp, color: pierre('string.regex') },
  { tag: [tags.keyword, tags.definitionKeyword, tags.moduleKeyword, tags.controlKeyword, tags.operatorKeyword], color: pierre('keyword') },
  { tag: tags.operator, color: pierre('operator') },
  { tag: [tags.punctuation, tags.separator, tags.bracket], color: pierre('punctuation') },
  { tag: tags.number, color: pierre('number') },
  { tag: tags.bool, color: pierre('boolean') },
  { tag: tags.null, color: pierre('constant') },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: pierre('function.method') },
  { tag: [tags.typeName, tags.className], color: pierre('type') },
  { tag: [tags.variableName, tags.definition(tags.variableName)], color: pierre('variable') },
  { tag: [tags.propertyName, tags.definition(tags.propertyName)], color: pierre('property') },
  { tag: tags.self, color: pierre('variable.special') },
])

async function start (): Promise<void> {
  if (!input) return
  const code = await startingCode()
  let timer: ReturnType<typeof setTimeout> | undefined

  const view = new EditorView({
    parent: input,
    doc: code,
    extensions: [
      basicSetup,
      javascript({ typescript: true }),
      theme,
      syntaxHighlighting(highlight),
      EditorView.updateListener.of((update) => {
        if (!update.docChanged) return
        const text = update.state.doc.toString()
        if (text === originalCode()) localStorage.removeItem(storageKey())
        else localStorage.setItem(storageKey(), text)
        clearTimeout(timer)
        timer = setTimeout(() => run(text), RUN_DELAY)
      }),
    ],
  })
  run(code)

  document.querySelector('[data-action="share"]')?.addEventListener('click', async () => {
    writeHash(await encode(view.state.doc.toString()))
    try {
      await navigator.clipboard.writeText(location.href)
      showStatus('link copied')
    } catch {
      showStatus('the link is in the address bar')
    }
  })

  document.querySelector('[data-action="reset"]')?.addEventListener('click', () => {
    writeHash()
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: originalCode() } })
  })

  const goTo = (index: number): void => {
    showStep(index)
    writeHash()
    if (!stepsHaveCode) return
    const code = localStorage.getItem(storageKey()) ?? originalCode()
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code } })
  }
  document.querySelector('[data-action="previous-step"]')?.addEventListener('click', () => goTo(stepIndex - 1))
  document.querySelector('[data-action="next-step"]')?.addEventListener('click', () => goTo(stepIndex + 1))

  // The notes can fold down to their heading, to give the code more room
  const toggle = document.querySelector<HTMLButtonElement>('[data-action="toggle-steps"]')
  const setCollapsed = (collapsed: boolean): void => {
    layout?.toggleAttribute('data-steps-collapsed', collapsed)
    toggle?.setAttribute('aria-expanded', String(!collapsed))
    if (toggle) toggle.textContent = collapsed ? 'show' : 'hide'
  }
  setCollapsed(localStorage.getItem(COLLAPSED_KEY) === 'true')
  toggle?.addEventListener('click', () => {
    const collapsed = !layout?.hasAttribute('data-steps-collapsed')
    localStorage.setItem(COLLAPSED_KEY, String(collapsed))
    setCollapsed(collapsed)
  })

  for (const tab of document.querySelectorAll<HTMLButtonElement>('[data-show]')) {
    tab.addEventListener('click', () => {
      if (layout && tab.dataset.show) layout.dataset.view = tab.dataset.show
      for (const other of document.querySelectorAll('[data-show]')) {
        other.setAttribute('aria-selected', String(other === tab))
      }
    })
  }
}

void start()
