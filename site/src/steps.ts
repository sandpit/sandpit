import { getEntry } from 'astro:content'

/** One step of the notes under the editor. `code`, when present, replaces the editor's code. */
export interface Step {
  /** The heading, as HTML. */
  title: string
  html: string
  code?: string
}

/** Splits rendered notes into steps, one for each `## ` heading. */
export async function notesFor (id: string): Promise<Step[]> {
  const entry = await getEntry('notes', id)
  const html = entry?.rendered?.html ?? ''
  return html.split(/(?=<h2[\s>])/).flatMap((part) => {
    const heading = /^<h2[^>]*>([\s\S]*?)<\/h2>/.exec(part)
    if (!heading?.[1]) return []
    return [{ title: heading[1], html: part.slice(heading[0].length).trim() }]
  })
}

// Each playground step's code is a file in play/steps, in name order
const stepCode = import.meta.glob<string>('../play/steps/*.ts', { query: '?raw', import: 'default', eager: true })

/** The playground steps: the notes, each with the code for that step. */
export async function playSteps (): Promise<Step[]> {
  const notes = await notesFor('play')
  const files = Object.keys(stepCode).sort()
  if (notes.length !== files.length) {
    throw new Error(`play/notes.md has ${notes.length} steps, but play/steps has ${files.length} files`)
  }
  return notes.map((step, index) => ({ ...step, code: stepCode[files[index] ?? ''] ?? '' }))
}
