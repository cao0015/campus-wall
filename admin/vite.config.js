/// <reference types="vitest" />
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

const alias = [
  {
    find: '@',
    replacement: fileURLToPath(new URL('./src', import.meta.url))
  }
]

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const { ADMIN_PROXY_TARGET } = loadEnv(mode, process.cwd(), '')
  const target = ADMIN_PROXY_TARGET || 'http://127.0.0.1:3000'
  const proxy = {
    '/api': { target, changeOrigin: true },
    '/uploads': { target, changeOrigin: true },
    '/ws': { target, ws: true, changeOrigin: true }
  }
  return {
    plugins: [vue()],
    resolve: { alias },
    server: {
      port: 8888,
      open: true,
      proxy
    },
    preview: { proxy },
    test: {
      globals: true,
      environment: 'happy-dom',
      include: ['src/**/*.{test,spec}.{js,ts}']
    }
  }
})
