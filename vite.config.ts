import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// `base: './'` keeps the built site portable: it works at a GitHub Pages
// project URL (/FileSure/) and at a root domain (filesure.in, Vercel) unchanged.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
