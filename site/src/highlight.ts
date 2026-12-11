import { codeToHtml, pierreDark, type Theme } from '@pierre/highlights'

// The site is monochrome, so code uses shades of gray. Each gray passes 4.5:1 on the background.
function grayFor (scope: string): string {
  const root = scope.split('.')[0] ?? scope
  if (root === 'comment') return '#7a7a7a'
  if (['string', 'template_string', 'text'].includes(root)) return '#8a8a8a'
  if (['keyword', 'tag', 'tag_name', 'at_keyword', 'preproc', 'constructor'].includes(root)) return '#ffffff'
  if (['punctuation', 'operator'].includes(root)) return '#8a8a8a'
  return '#d4d4d4'
}

/** Pierre's dark theme with every token color replaced by a gray. */
const mono: Theme = {
  name: 'Sandpit mono',
  appearance: 'dark',
  style: {
    ...pierreDark.style,
    background: '#0a0a0a',
    'editor.background': '#0a0a0a',
    'editor.foreground': '#d4d4d4',
    syntax: Object.fromEntries(Object.keys(pierreDark.style.syntax ?? {}).map((scope) => [scope, { color: grayFor(scope) }])),
  },
}

/** Highlights code with Pierre's highlighter at build time, so pages ship no highlighting code. */
export function highlight (code: string, lang: string): string {
  // codeToHtml returns bytes that the next call can overwrite, so decode them at once
  return new TextDecoder().decode(codeToHtml(code.replace(/\n$/, ''), { lang, theme: mono }))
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
