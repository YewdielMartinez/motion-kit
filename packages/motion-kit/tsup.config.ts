import { defineConfig } from 'tsup';

// One build with shared chunks, so every entry (`motion-kit`, `/react`, `/elements`,
// `/theme`…) shares a single copy of the core (one ticker, one pointer listener,
// one registration, one theme state).
export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'auto/index': 'src/auto/index.ts',
    'react/index': 'src/react/index.ts',
    'elements/index': 'src/elements/index.ts',
    'theme/index': 'src/theme/index.ts',
    'theme/generate': 'src/theme/generate.ts',
    'gl/index': 'src/gl/index.ts',
  },
  format: ['esm'],
  target: 'es2022',
  dts: true,
  sourcemap: false,
  splitting: true,
  clean: true,
  external: ['gsap', 'react', '@material/material-color-utilities'],
  // The React entry keeps its own 'use client' directive from src/react/index.ts.
});
