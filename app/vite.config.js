import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Offline-first (NFR1): precache the app shell; symbol images, audio and the model artefact are
// cached at runtime with a cache-first strategy so the board works with no connection. The worker
// is src/service-worker/sw.js, which installs the precache several files at a time.
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src/service-worker',
      filename: 'sw.js',
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'design/icons/*.svg', 'photos/**/*.webp', 'symbols/**/*', 'audio/**/*', 'models/**/*.json'],
      manifest: {
        name: 'Vuga — Amagambo yanjye',
        short_name: 'Vuga',
        description: 'Hitamo amashusho uvuge ubutumwa bwawe mu Kinyarwanda.',
        lang: 'rw',
        display: 'standalone',
        start_url: '/',
        background_color: '#F7F5EC',
        theme_color: '#176B62',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }]
      },
      // The runtime cache-first route for media is in src/service-worker/sw.js.
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,wav,mp3,json}'],
        rollupFormat: 'iife'
      }
    })
  ],
  server: { port: 5173 }
})
