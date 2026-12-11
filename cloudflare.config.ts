import { type CloudflareConfig, defineConfig } from 'cf/config'

// The site is static, so the Worker only serves the files in dist-site.
// Deploy with `bun run deploy`, which builds the site first.
const config: CloudflareConfig = defineConfig({
  accountId: '1f12960834ae2c36ac08812df07167c2',
  worker: {
    name: 'sandpit',
    compatibilityDate: '2026-12-01',
    domains: ['sandpitjs.com', 'www.sandpitjs.com'],
  },
})

export default config
