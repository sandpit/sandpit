import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const docs = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './src/content/docs' }),
  // `order` sets the place of a page in the docs sidebar
  schema: z.object({ title: z.string(), order: z.number() }),
})

// Step-by-step notes for the editor: one file for the playground, and one per sketch.
// Each `## ` heading starts a step. The id is the folder, like `play` or `sketches/flow`.
const notes = defineCollection({
  loader: glob({
    pattern: ['play/notes.md', 'sketches/*/notes.md'],
    base: '.',
    generateId: ({ entry }) => entry.replace(/\/notes\.md$/, ''),
  }),
  schema: z.object({}),
})

export const collections = { docs, notes }
