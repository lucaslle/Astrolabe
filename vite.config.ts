import preact from '@preact/preset-vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [preact()],
  clearScreen: false,
  server: { port: 1420, strictPort: true, watch: { ignored: ['**/src-tauri/**'] } },
  // The CSP refuses data: fonts, so assets stay as files.
  build: { target: ['chrome111', 'safari16.4'], assetsInlineLimit: 0 },
});
