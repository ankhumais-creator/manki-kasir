import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'
import { pekerjaLuring } from './alat/pwa.ts'

export default defineConfig({
  base: './',
  optimizeDeps: { entries: ['index.html'] },
  plugins: [svelte(), pekerjaLuring()],
  // Peta berkasnya dibaca alat/ukuran.mjs.
  build: { target: 'chrome105', reportCompressedSize: false, manifest: true },
})
