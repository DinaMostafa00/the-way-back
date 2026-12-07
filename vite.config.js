import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // relative asset paths, so the build also works from a sub-folder
  base: './',
  // three.js alone is ~600 kB; one bundle is fine for a single-page story
  build: { chunkSizeWarningLimit: 1400 },
})
