import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type UserConfig } from 'vite'
import { sketches } from './sketches'

const root = fileURLToPath(new URL('.', import.meta.url))

// Each folder in sketches/ is a page. Adding a sketch means adding a folder and an entry in sketches.ts.
const folders = readdirSync(`${root}sketches`, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
const listed = sketches.map((sketch) => sketch.slug)
const unlisted = folders.filter((folder) => !listed.includes(folder))
const missing = listed.filter((slug) => !folders.includes(slug))
if (unlisted.length > 0 || missing.length > 0) {
  throw new Error(`site/sketches.ts and site/sketches/ differ. Not listed: ${unlisted.join(', ') || 'none'}. No folder: ${missing.join(', ') || 'none'}.`)
}

const pages = ['index', 'react/index', ...folders.map((folder) => `sketches/${folder}/index`)]

const config: UserConfig = defineConfig({
  plugins: [react()],
  // The site imports 'sandpit' from source, so changes show up without a build
  resolve: { alias: { sandpit: fileURLToPath(new URL('../src/index.ts', import.meta.url)) } },
  build: {
    outDir: '../dist-site',
    emptyOutDir: true,
    rollupOptions: {
      input: Object.fromEntries(pages.map((page) => [page, `${root}${page}.html`])),
    },
  },
})

export default config
