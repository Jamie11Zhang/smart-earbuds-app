import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Served from https://<user>.github.io/smart-earbuds-app/ on GitHub Pages.
  base: '/smart-earbuds-app/',
  plugins: [react(), tailwindcss()],
})
