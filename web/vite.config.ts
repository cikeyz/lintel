// Vite config for the Lintel SPA. The API runs as its own process (app/);
// dev and preview proxy /v1 to it so the browser sees one origin, the same
// shape production uses (security-privacy.md: no CORS, SPA same-origin).
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const api = process.env.LINTEL_API_URL ?? 'http://127.0.0.1:3000';
// changeOrigin stays false: the API checks the exact browser Origin (APP_ORIGIN).
const proxy = { '/v1': { target: api, changeOrigin: false } };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // contracts/zod/index.ts imports zod; resolve it from this package.
    alias: { zod: fileURLToPath(new URL('./node_modules/zod', import.meta.url)) },
  },
  server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy, fs: { allow: ['..'] } },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true, proxy },
  // The contract Zod module is one shared chunk; 700 kB keeps the warning for real growth.
  build: { sourcemap: false, target: 'es2022', chunkSizeWarningLimit: 700 },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/setup.ts'],
  },
});
