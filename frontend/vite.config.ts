import { fileURLToPath, URL } from 'node:url'
import ui from '@nuxt/ui/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { CONTENT_SECURITY_POLICY } from './content-security-policy.ts'
import { nuxtUiOptions } from './nuxt-ui.options.ts'

const backend = process.env['BACKEND_URL'] ?? 'http://localhost:8080'

export default defineConfig({
  plugins: [vue(), ui(nuxtUiOptions)],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { chunkSizeWarningLimit: 800 },
  preview: { headers: { 'Content-Security-Policy': CONTENT_SECURITY_POLICY } },
  server: { proxy: { '/api': backend, '/v3': backend, '/swagger-ui': backend } },
})
