// @ts-check

import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'

import react from '@astrojs/react'
import mdx from '@astrojs/mdx'
import { localReview } from './src/lib/deployment'

// https://astro.build/config
export default defineConfig({
  vite: {
    server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local-review/**'] } },
    // @ts-ignore - Vite version mismatch between Astro (6.4) and @tailwindcss/vite (7.3)
    plugins: [tailwindcss()],
  },

  integrations: [
    react(),
    mdx(),
    {
      name: 'paper-gallery-submissions',
      hooks: {
        'astro:config:setup': ({ injectRoute }) => {
          // Keep the private client and upload workflow out of the Pages bundle.
          injectRoute({
            pattern: '/submit',
            entrypoint: localReview ? './src/routes/submit.astro' : './src/routes/suggest.astro',
          })
          if (localReview) injectRoute({ pattern: '/review', entrypoint: './src/routes/review.astro' })
        },
      },
    },
  ],
  site: 'https://LongHZ140516.github.io',
  base: '/PaperGallery',
})
