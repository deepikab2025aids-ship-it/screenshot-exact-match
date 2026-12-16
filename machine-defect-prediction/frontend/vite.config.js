import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The browser calls /api/...; Vite forwards it to the Python backend.
const proxy = { '/api': process.env.BACKEND_URL || 'http://127.0.0.1:8000' };

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true, proxy },
  preview: { port: 5173, strictPort: true, proxy },
  build: { chunkSizeWarningLimit: 900 },
});
