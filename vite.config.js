import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    watch: {
      // Network drives can fail with native filesystem watch events.
      usePolling: true,
      interval: 300,
      binaryInterval: 1000,
      // Static tour frames are served normally; restart after replacing them.
      ignored: ['**/public/assets/tower/**'],
    },
  },
})
