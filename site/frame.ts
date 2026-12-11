import { sketches } from './sketches'

/**
 * Adds the title, notes, and links around a sketch. Sketches do not import this,
 * so each sketch's source shows only Sandpit.
 *
 * With `?embed` in the URL (the gallery previews), the frame and the settings panel
 * are hidden by CSS.
 */
const REPOSITORY = 'https://github.com/sandpit/sandpit/blob/main/site/sketches'

const slug = location.pathname.match(/\/sketches\/([^/]+)/)?.[1]
const sketch = sketches.find((item) => item.slug === slug)

if (new URLSearchParams(location.search).has('embed')) {
  document.documentElement.dataset.embed = ''
}

if (sketch) {
  document.title = `${sketch.title} · Sandpit`

  const header = document.createElement('header')
  header.className = 'frame'
  const home = Object.assign(document.createElement('a'), { href: '/', className: 'frame-home', textContent: '⛱ Sandpit' })
  const title = Object.assign(document.createElement('h1'), { textContent: sketch.title })
  const description = Object.assign(document.createElement('p'), { textContent: sketch.description })
  const hint = Object.assign(document.createElement('p'), { className: 'frame-hint', textContent: sketch.hint })
  const source = Object.assign(document.createElement('a'), {
    href: `${REPOSITORY}/${sketch.slug}/main.ts`,
    textContent: 'View source',
  })
  header.append(home, title, description, hint, source)
  document.body.append(header)
}
