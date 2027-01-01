import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
// The profiling build of React DOM: as fast as production, and it adds React's own tracks
// ("Scheduler ⚛", "Components ⚛") to the Chrome DevTools Performance panel.
export default defineConfig({
  plugins: [react()],
  resolve: {alias: {'react-dom/client': 'react-dom/profiling'}},
  // source maps: DevTools then names builds.jsx (not the bundle) in stacks, e.g. the forced-reflow stack
  build: {minify: false, sourcemap: true},
  // keep function names (Row, Results) in the bundle, so React's DevTools tracks show them
  esbuild: {keepNames: true},
  worker: {format: 'es'},
});
