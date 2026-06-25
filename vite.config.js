import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { readFileSync } from 'fs'


const pkg = JSON.parse(readFileSync('./package.json', 'utf-8'))

export default defineConfig({
  server: {
    host: true,   // expose to local network
    https: true,  // camera API requires HTTPS on non-localhost devices
    proxy: {
      '/api': {
        target: 'http://192.168.1.9:8000',
        changeOrigin: true,
      },

      '/tally-images': {
        target: 'http://192.168.2.135',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/tally-images/, '/tally'),
      },
    }
  },
  plugins: [
    react(),
    tailwindcss(),
    basicSsl(),   // auto-generates a self-signed cert for dev
  ],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  // Pre-bundle CommonJS packages so Vite never serves a stale 504 for them
  optimizeDeps: {
    include: ['jsqr', 'qrcode.react'],
  },
  
})