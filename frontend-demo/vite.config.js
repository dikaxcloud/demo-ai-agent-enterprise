import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 2008,
    host: '0.0.0.0',
    strictPort: true,
    proxy: {
      // Proxy semua request API ke backend
      '/api': {
        target: 'http://localhost:2011',
        changeOrigin: true,
        secure: false,
      },
      '/health': {
        target: 'http://localhost:2011',
        changeOrigin: true,
        secure: false,
      },
      '/ws': {
        target: 'ws://localhost:2011',
        ws: true,
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
})
