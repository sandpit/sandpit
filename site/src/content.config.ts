import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const docs = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './src/content/docs' }),
  // `order` sets the place of a page in the docs sidebar
  schema: z.object({ title: z.string(), order: z.number() }),
})

export const collections = { docs }
