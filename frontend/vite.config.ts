import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The browser only ever talks to the gateway. Everything under /api is proxied
// there (keep the /api prefix — the gateway routes on /api/<service>/...).
// Override the target for Docker with VITE_GATEWAY_URL.
const gateway = process.env.VITE_GATEWAY_URL || 'http://localhost:8080'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    proxy: {
      '/api': { target: gateway, changeOrigin: true },
    },
  },
})
