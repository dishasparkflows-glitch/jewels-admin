import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5175,
    host: true,
    watch: {
      ignored: ['**/.vite-check/**', '**/dist/**'],
    },
    headers: {
      'Permissions-Policy': 'unload=(*)',
    },
    proxy: {
      '/uploads': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
    },
  },
})
