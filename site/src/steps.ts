import { getEntry } from 'astro:content'
import { splitSteps, withCode, type Step } from './split-steps'

export type { Step }

/** The steps in `play/notes.md` or `sketches/<slug>/notes.md`. */
export async function notesFor (id: string): Promise<Step[]> {
  const entry = await getEntry('notes', id)
  return splitSteps(entry?.rendered?.html ?? '')
}

// Each playground step's code is a file in play/steps, in name order
const stepCode = import.meta.glob<string>('../play/steps/*.ts', { query: '?raw', import: 'default', eager: true })

/** The playground steps: the notes, each with the code for that step. */
export async function playSteps (): Promise<Step[]> {
  return withCode(await notesFor('play'), stepCode)
}
