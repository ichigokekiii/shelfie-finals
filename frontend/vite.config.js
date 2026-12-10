import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Laravel's address. Set API_PROXY_TARGET to test against another port.
const apiTarget = process.env.API_PROXY_TARGET || 'http://localhost:8000'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],
  define: {
    'import.meta.env.VITE_DEFAULT_ADMIN_URL': JSON.stringify(
      command === 'serve' ? new URL('/admin', apiTarget).href : '/admin',
    ),
  },
  server: {
    // The browser talks only to Vite. Vite passes these paths on to Laravel,
    // so both look like one website and no CORS setup is needed.
    proxy: {
      '/api': apiTarget,
      '/sanctum': apiTarget,
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
  },
}))
