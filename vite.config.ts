import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import electron from 'vite-plugin-electron/simple'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    electron({
      main: {
        entry: 'electron/main.ts',
        vite: {
          build: {
            rollupOptions: {
              external: ['electron', 'fs', 'path', 'fs-extra', 'child_process', 'os', 'sharp', 'chokidar', 'turndown', 'turndown-plugin-gfm', 'mammoth', 'docx', /^node:/],
            },
          },
        },
      },
      preload: {
        input: 'electron/preload.ts',
      },
      renderer: {},
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    hmr: false, // DISABLE HMR - causes memory leaks
    watch: {
      ignored: ['**/node_modules/**', '**/dist/**', '**/dist-electron/**'],
    },
  },
  optimizeDeps: {
    force: true, // Always re-optimize
  },
  cacheDir: 'node_modules/.vite-clean', // Use fresh cache dir
})
