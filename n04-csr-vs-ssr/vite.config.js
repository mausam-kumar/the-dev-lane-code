import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {resolve} from 'node:path';
// Two pages from the same App: csr.html (empty root, the browser renders) and ssr.html (a template the server fills).
// LIGHT=1: the same pages without the rest-of-app stand-in (only React + the page), built into dist-light/
const LIGHT = process.env.LIGHT === '1';
export default defineConfig({
  plugins: [react()],
  resolve: {alias: LIGHT ? [{find: /^\.\/rest-of-app\.js$/, replacement: resolve(import.meta.dirname, 'src/empty.js')}] : []},
  build: {
    outDir: LIGHT ? 'dist-light' : 'dist',
    sourcemap: true,
    modulePreload: {polyfill: false},
    rollupOptions: {
      input: {csr: resolve(import.meta.dirname, 'csr.html'), 'csr-fast': resolve(import.meta.dirname, 'csr-fast.html'), ssr: resolve(import.meta.dirname, 'ssr.html')},
      // readable names in the Network tab: react.js, rest-of-app.js, and a small file for each page
      output: {manualChunks: (id) => (id.includes('node_modules') ? 'react' : id.includes('rest-of-app') ? 'rest-of-app' : /src\/(App|ProductPage|AddToCart|api)\.jsx?/.test(id) ? 'page' : undefined)},
    },
  },
});
