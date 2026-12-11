import { sketches } from '../sketches'

const gallery = document.getElementById('gallery')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

// Browsers allow a limited number of live WebGL contexts, and each preview runs a
// full sketch. So a preview runs only while its card is near the screen, and its
// iframe is removed when the card scrolls away.
const observer = new IntersectionObserver((entries) => {
  for (const { target: preview, isIntersecting } of entries) {
    if (!(preview instanceof HTMLElement)) continue
    const frame = preview.querySelector('iframe')
    if (isIntersecting && !frame) {
      const iframe = document.createElement('iframe')
      iframe.src = preview.dataset.src ?? ''
      iframe.title = preview.dataset.title ?? ''
      iframe.tabIndex = -1
      iframe.setAttribute('aria-hidden', 'true')
      iframe.addEventListener('load', () => iframe.classList.add('loaded'), { once: true })
      preview.append(iframe)
    } else if (!isIntersecting && frame) {
      frame.remove()
    }
  }
}, { rootMargin: '150px 0px' })

for (const sketch of sketches) {
  const item = document.createElement('li')
  item.className = 'card'

  const preview = document.createElement('div')
  preview.className = 'preview'
  preview.dataset.src = `/sketches/${sketch.slug}/?embed`
  preview.dataset.title = `${sketch.title} preview`

  const heading = document.createElement('h3')
  const link = Object.assign(document.createElement('a'), {
    href: `/sketches/${sketch.slug}/`,
    className: 'card-link',
    textContent: sketch.title,
  })
  heading.append(link)
  const description = Object.assign(document.createElement('p'), { textContent: sketch.description })

  item.append(preview, heading, description)
  gallery?.append(item)
  if (!reducedMotion) observer.observe(preview)
}

// Copy the install command
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-copy]')) {
  const status = button.querySelector('.install-status')
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy ?? '')
      if (status) status.textContent = 'Copied'
    } catch {
      if (status) status.textContent = 'Select and copy'
    }
    setTimeout(() => { if (status) status.textContent = '' }, 1600)
  })
}
