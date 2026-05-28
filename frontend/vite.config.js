import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/static': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/hospitals': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/hospital': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/doctors': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/dashboard': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/book': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/check-availability': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/register-hospital': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/login': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/signup': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/add-review': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/doctor': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/admin': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/hospital-status': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/booking-details': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/cancel-booking': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/chatbot': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/logout': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      }
    }
  }
})
