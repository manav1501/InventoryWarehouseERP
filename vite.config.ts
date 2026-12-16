import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    strictPort: false,
    watch: {
      // Windows often locks large media; watching them can crash Vite with EBUSY
      ignored: ['**/public/media/**'],
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('recharts') || id.includes('d3-') || id.includes('victory-vendor')) return 'charts'
          if (id.includes('xlsx') || id.includes('jspdf') || id.includes('html2canvas') || id.includes('dompurify')) return 'export'
          if (id.includes('framer-motion')) return 'motion'
          if (id.includes('@tanstack')) return 'table'
          if (id.includes('@radix-ui') || id.includes('cmdk') || id.includes('sonner')) return 'ui'
          if (id.includes('react-dom') || id.includes('/react/') || id.includes('react-router') || id.includes('scheduler')) return 'react-vendor'
          if (id.includes('zod') || id.includes('react-hook-form') || id.includes('@hookform') || id.includes('date-fns')) return 'forms'
        },
      },
    },
  },
})
