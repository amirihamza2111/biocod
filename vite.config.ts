import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        // three.js is only needed by the 3D page; keep it out of the main bundle.
        manualChunks: { three: ['three'] },
      },
    },
  },
})
