import { codeToHtml, pierreDark } from '@pierre/highlights'

/** Highlights code with Pierre's highlighter at build time, so pages ship no highlighting code. */
export function highlight (code: string, lang: string): string {
  // codeToHtml returns bytes that the next call can overwrite, so decode them at once
  return new TextDecoder().decode(codeToHtml(code.replace(/\n$/, ''), { lang, theme: pierreDark }))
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
