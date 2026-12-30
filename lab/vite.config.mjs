import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  root: 'lab/web',
  plugins: [vue()],
  build: { assetsInlineLimit: 0, outDir: '../../dist/research-lab', emptyOutDir: true }
})
