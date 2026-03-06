import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/call': 'http://localhost:3001',
      '/voices': 'http://localhost:3001',
      '/call-status': 'http://localhost:3001',
      '/health': 'http://localhost:3001',
    },
  },
});
