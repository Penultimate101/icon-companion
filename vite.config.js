import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// base './' so the build works on GitHub Pages under /icon-companion/
export default defineConfig({
  base: './',
  plugins: [vue()],
})
