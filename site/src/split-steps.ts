/** One step of the notes under the editor. `code`, when present, replaces the editor's code. */
export interface Step {
  /** The heading, as HTML. */
  title: string
  html: string
  code?: string
}

/** Splits rendered notes into steps, one for each `<h2>`. Text before the first heading is dropped. */
export function splitSteps (html: string): Step[] {
  return html.split(/(?=<h2[\s>])/).flatMap((part) => {
    const heading = /^<h2[^>]*>([\s\S]*?)<\/h2>/.exec(part)
    if (!heading?.[1]) return []
    return [{ title: heading[1], html: part.slice(heading[0].length).trim() }]
  })
}

/**
 * Gives each step the code from one file, pairing them in file name order.
 * Throws when the counts differ, so the build fails instead of showing a step with no code.
 */
export function withCode (steps: Step[], files: Record<string, string>): Step[] {
  const names = Object.keys(files).sort()
  if (steps.length !== names.length) {
    throw new Error(`The notes have ${steps.length} steps, but there are ${names.length} code files`)
  }
  return steps.map((step, index) => {
    const code = files[names[index] ?? '']
    if (code === undefined) throw new Error(`No code for step ${index + 1}`)
    return { ...step, code }
  })
}
