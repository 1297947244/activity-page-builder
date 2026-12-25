import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:3001',
      '/built': 'http://localhost:3001',
      '/built-assets': 'http://localhost:3001',
    },
  },
})
