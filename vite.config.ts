import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: { target: 'es2022' },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    // AI Studio sets DISABLE_HMR to stop the preview flickering during agent edits.
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
});
