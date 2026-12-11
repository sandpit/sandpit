import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type UserConfig } from 'vite'

const pages = ['index', 'particles/index', 'drawing/index', 'webgl/index', 'react/index']

const config: UserConfig = defineConfig({
  plugins: [react()],
  // Examples import 'sandpit' from source, so changes show up without a build
  resolve: { alias: { sandpit: fileURLToPath(new URL('../src/index.ts', import.meta.url)) } },
  build: {
    outDir: '../dist-examples',
    emptyOutDir: true,
    rollupOptions: {
      input: Object.fromEntries(pages.map((page) => [page, fileURLToPath(new URL(`${page}.html`, import.meta.url))])),
    },
  },
})

export default config
