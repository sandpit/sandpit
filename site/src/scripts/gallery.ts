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

  item.append(preview, heading, description)
  gallery?.append(item)
  if (!reducedMotion) observer.observe(preview)
})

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
