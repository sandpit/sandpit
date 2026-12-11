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
/** The most code a share link can hold. A small link can expand to a huge string. */
const MAX_SHARED_BYTES = 256 * 1024

const layout = document.querySelector<HTMLElement>('.editor')
const input = document.querySelector<HTMLElement>('.editor-input')
const stage = document.querySelector<HTMLElement>('.editor-sketch')
const status = document.querySelector<HTMLOutputElement>('.editor-status')
const { code: original, storageKey } = readData()

/** Reads the code and storage key that the page put in a JSON script tag. */
function readData (): { code: string, storageKey: string } {
  const data: unknown = JSON.parse(document.getElementById('editor-data')?.textContent ?? '{}')
  const field = (key: string): string => {
    const value: unknown = typeof data === 'object' && data !== null ? Reflect.get(data, key) : undefined
    if (typeof value !== 'string') throw new Error(`The editor needs a "${key}" string`)
    return value
  }
  return { code: field('code'), storageKey: field('storageKey') }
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
  const shared = new URLSearchParams(location.hash.slice(1)).get(HASH_KEY)
  if (shared) {
    try {
      return await decode(shared)
    } catch {
      showStatus('The link has code that could not be read, so the editor shows the original.', true)
    }
  }
  return localStorage.getItem(storageKey) ?? original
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
        if (text === original) localStorage.removeItem(storageKey)
        else localStorage.setItem(storageKey, text)
        clearTimeout(timer)
        timer = setTimeout(() => run(text), RUN_DELAY)
      }),
    ],
  })
  run(code)

  document.querySelector('[data-action="share"]')?.addEventListener('click', async () => {
    const hash = `#${HASH_KEY}=${await encode(view.state.doc.toString())}`
    history.replaceState(history.state, '', hash)
    try {
      await navigator.clipboard.writeText(location.href)
      showStatus('link copied')
    } catch {
      showStatus('the link is in the address bar')
    }
  })

  document.querySelector('[data-action="reset"]')?.addEventListener('click', () => {
    history.replaceState(history.state, '', location.pathname)
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: original } })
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
