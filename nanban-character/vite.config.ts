import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // Not the app's port, so both can run together
  server: { port: 5180, strictPort: true },
})
