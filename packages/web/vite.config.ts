import path from 'path'

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 22451,
    proxy: {
      '/api': {
        target: 'http://localhost:15192',
        changeOrigin: true,
      },
    },
  },
})
