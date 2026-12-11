import { codeToHtml, pierreDark, type Theme } from '@pierre/highlights'

// The site is monochrome, so code rests in shades of gray. Each gray passes 4.5:1 on the background.
function grayFor (scope: string): string {
  const root = scope.split('.')[0] ?? scope
  if (root === 'comment') return '#7a7a7a'
  if (['string', 'template_string', 'text'].includes(root)) return '#8a8a8a'
  if (['keyword', 'tag', 'tag_name', 'at_keyword', 'preproc', 'constructor'].includes(root)) return '#ffffff'
  if (['punctuation', 'operator'].includes(root)) return '#8a8a8a'
  return '#d4d4d4'
}

// Each token color is a CSS variable, named after its scope, that falls back to Pierre's color
const tokens = Object.entries(pierreDark.style.syntax ?? {}).flatMap(([scope, value]) => {
  const settings = typeof value === 'string' ? { color: value } : value
  return settings.color ? [{ scope, name: scope.replace(/[^a-z0-9]+/gi, '-'), color: settings.color, settings }] : []
})

const theme: Theme = {
  name: 'Sandpit',
  appearance: 'dark',
  style: {
    'editor.background': 'background',
    'editor.foreground': 'foreground',
    syntax: Object.fromEntries(tokens.map(({ scope, name, settings }) => [scope, { ...settings, color: name }])),
  },
  cssVariables: {
    prefix: '--hl-',
    defaults: { background: '#0a0a0a', foreground: '#d4d4d4', ...Object.fromEntries(tokens.map(({ name, color }) => [name, color])) },
  },
}

/**
 * Code is gray until the pointer is over it, then it shows Pierre's colors.
 * Touch screens have no hover, so they always show the colors.
 */
export const highlightStyles = `@media (hover: hover) {
  pre.highlights:not(:hover) { ${tokens.map(({ scope, name }) => `--hl-${name}: ${grayFor(scope)};`).join(' ')} }
}`

/** Highlights code with Pierre's highlighter at build time, so pages ship no highlighting code. */
export function highlight (code: string, lang: string): string {
  // codeToHtml returns bytes that the next call can overwrite, so decode them at once
  return new TextDecoder().decode(codeToHtml(code.replace(/\n$/, ''), { lang, theme }))
}

// The few hast node shapes this plugin reads
interface Text { type: 'text', value: string }
interface Element { type: 'element', tagName: string, properties?: { className?: unknown }, children: Node[] }
interface Raw { type: 'raw', value: string }
type Node = Text | Element | Raw | { type: string, children?: Node[] }

function textOf (node: Node): string {
  if (node.type === 'text' && 'value' in node) return node.value
  return 'children' in node && node.children ? node.children.map(textOf).join('') : ''
}

/**
 * A rehype plugin that replaces each `<pre><code class="language-x">` block from
 * Markdown with Pierre's HTML.
 */
export function rehypePierre () {
  return (tree: Node): void => {
    const visit = (node: Node): void => {
      if (!('children' in node) || !node.children) return
      node.children = node.children.map((child) => {
        if (child.type !== 'element' || !('tagName' in child) || child.tagName !== 'pre') {
          visit(child)
          return child
        }
        const code = child.children.find((item): item is Element => item.type === 'element' && 'tagName' in item && item.tagName === 'code')
        if (!code) return child
        const className = code.properties?.className
        const classes = Array.isArray(className) ? className.map(String) : []
        const lang = classes.find((name) => name.startsWith('language-'))?.slice('language-'.length) ?? 'text'
        const raw: Raw = { type: 'raw', value: highlight(textOf(code), lang) }
        return raw
      })
    }
    visit(tree)
  }
}
