import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Ruta @/ como en shadcn: @/components/ui, @/lib/utils
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    // Permite compartir la web con un túnel de Cloudflare (cloudflared tunnel --url http://localhost:5173)
    allowedHosts: ['.trycloudflare.com'],
    proxy: {
      // Puerto de la API de Compa; se puede cambiar con la variable COMPA_API_PUERTO.
      '/api': `http://localhost:${process.env.COMPA_API_PUERTO || 8010}`,
    },
  },
})
