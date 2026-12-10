import { defineConfig, type UserConfigExport } from 'tsdown'

const config: UserConfigExport = defineConfig([
  // ESM for bundlers. Dependencies stay external so apps can dedupe them.
  {
    entry: { index: 'src/index.ts' },
    format: 'esm',
    platform: 'browser',
    dts: true,
  },
  // A single file for <script> tags and CodePen, exposing a global `Sandpit`.
  {
    entry: { sandpit: 'src/browser.ts' },
    format: 'iife',
    platform: 'browser',
    globalName: 'Sandpit',
    minify: true,
    deps: { alwaysBundle: [/.*/], onlyBundle: false },
    outputOptions: { exports: 'default' },
  },
])

export default config
