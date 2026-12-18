import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@': path.resolve(__dirname, './src') } },
    // maplibre-gl 6 loads its worker relative to its own module; pre-bundling breaks that path.
    optimizeDeps: { exclude: ['maplibre-gl'] },
    server: {
      port: 5173,
      // Dev: forward /api to the API repo running locally (gnss-platform-api).
      proxy: { '/api': env.API_PROXY_TARGET || 'http://localhost:3000' },
    },
  }
})
