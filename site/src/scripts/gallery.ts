import { sketches } from '../sketches'

const gallery = document.getElementById('gallery')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

/** Makes a hidden sketch iframe that fades in when it loads. */
function frameFor (container: HTMLElement): HTMLIFrameElement {
  const iframe = document.createElement('iframe')
  iframe.src = container.dataset.src ?? ''
  iframe.title = container.dataset.title ?? ''
  iframe.tabIndex = -1
  iframe.setAttribute('aria-hidden', 'true')
  iframe.addEventListener('load', () => iframe.classList.add('loaded'), { once: true })
  return iframe
}

// The hero runs the lead sketch, and people can play with it
const hero = document.querySelector<HTMLElement>('.hero')
if (hero && !reducedMotion) hero.append(frameFor(hero))

// Browsers allow a limited number of live WebGL contexts, and each preview runs a
// full sketch. So a preview runs only while its card is near the screen, and its
// iframe is removed when the card scrolls away.
const observer = new IntersectionObserver((entries) => {
  for (const { target: preview, isIntersecting } of entries) {
    if (!(preview instanceof HTMLElement)) continue
    const frame = preview.querySelector('iframe')
    if (isIntersecting && !frame) preview.append(frameFor(preview))
    else if (!isIntersecting && frame) frame.remove()
  }
}, { rootMargin: '150px 0px' })

sketches.forEach((sketch, index) => {
  const item = document.createElement('li')
  item.className = 'card'

  const preview = document.createElement('div')
  preview.className = 'preview'
  preview.dataset.src = `/sketches/${sketch.slug}/?embed`
  preview.dataset.title = `${sketch.title} preview`

  const heading = document.createElement('h3')
  const number = Object.assign(document.createElement('span'), { textContent: String(index + 1).padStart(3, '0') })
  const link = Object.assign(document.createElement('a'), {
    href: `/sketches/${sketch.slug}/`,
    className: 'card-link',
    textContent: sketch.title.toLowerCase(),
  })
  heading.append(link, number)
  const description = Object.assign(document.createElement('p'), { textContent: sketch.description })

  forwardHover(item, preview)
  item.append(preview, heading, description)
  gallery?.append(item)
  if (!reducedMotion) observer.observe(preview)
})

/**
 * The card link covers the preview, so a click opens the sketch. A mouse that moves over
 * the preview still reaches the sketch: the preview is on this site, so the gallery can
 * send pointer events to its canvas. Touch scrolls the page instead.
 */
function forwardHover (card: HTMLElement, preview: HTMLElement): void {
  let inside = false
  const send = (type: string, event: PointerEvent, x: number, y: number): void => {
    const canvas = preview.querySelector('iframe')?.contentDocument?.querySelector('#app canvas')
    canvas?.dispatchEvent(new PointerEvent(type, { pointerId: event.pointerId, pointerType: 'mouse', clientX: x, clientY: y }))
  }
  const update = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse') return
    const rect = preview.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const over = event.type !== 'pointerleave' && x >= 0 && y >= 0 && x <= rect.width && y <= rect.height
    if (over && !inside) send('pointerenter', event, x, y)
    if (over) send('pointermove', event, x, y)
    if (!over && inside) send('pointerleave', event, x, y)
    inside = over
  }
  card.addEventListener('pointermove', update)
  card.addEventListener('pointerleave', update)
}

// Copy the install command
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy]')) {
  const status = button.querySelector('.install-status')
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy ?? '')
      if (status) status.textContent = 'copied'
    } catch {
      if (status) status.textContent = 'select it'
    }
    setTimeout(() => { if (status) status.textContent = 'copy' }, 1600)
  })
}
