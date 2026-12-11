import { defineConfig, type UserConfigExport } from 'tsdown'
import mediabunny from './node_modules/mediabunny/package.json' with { type: 'json' }

// A <script> build cannot split files, and Mediabunny would make it six times larger.
// So that build loads it from jsDelivr, at the installed version, only when a sketch records.
const MEDIABUNNY_URL = `https://cdn.jsdelivr.net/npm/mediabunny@${mediabunny.version}/+esm`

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
    deps: { alwaysBundle: [/^(?!mediabunny$)/], neverBundle: ['mediabunny'], onlyBundle: false },
    outputOptions: { exports: 'default', paths: { mediabunny: MEDIABUNNY_URL } },
  },
])

export default config
