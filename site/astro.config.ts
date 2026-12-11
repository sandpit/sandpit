import { fileURLToPath } from 'node:url'
import mdx from '@astrojs/mdx'
import react from '@astrojs/react'
import { unified } from '@astrojs/markdown-remark'
import { defineConfig } from 'astro/config'
import { rehypePierre } from './src/highlight'

export default defineConfig({
  site: 'https://sandpitjs.com',
  outDir: '../dist-site',
  integrations: [mdx(), react()],
  markdown: {
    // Pierre's highlighter replaces Astro's, through a rehype plugin
    syntaxHighlight: false,
    processor: unified({ rehypePlugins: [rehypePierre] }),
  },
  vite: {
    // The site imports 'sandpit' from source, so changes show up without a build
    resolve: { alias: { sandpit: fileURLToPath(new URL('../src/index.ts', import.meta.url)) } },
  },
})
