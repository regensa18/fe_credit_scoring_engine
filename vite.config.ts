/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Backend services (see docs/TECHNICAL_DECISIONS.md, FE-009). Override with env vars if needed.
const GENERATOR_URL = process.env.GENERATOR_URL ?? 'http://localhost:8001'
const ENGINE_URL = process.env.ENGINE_URL ?? 'http://localhost:8000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    proxy: {
      // /generator-api/api/v1/presets -> http://localhost:8001/api/v1/presets
      '/generator-api': {
        target: GENERATOR_URL,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/generator-api/, ''),
      },
      '/engine-api': {
        target: ENGINE_URL,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/engine-api/, ''),
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
