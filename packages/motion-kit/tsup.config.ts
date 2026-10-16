import { defineConfig } from 'tsup';

// One build with shared chunks, so `motion-kit` and `motion-kit/react` share a
// single copy of the core (one ticker, one pointer listener, one registration).
export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'auto/index': 'src/auto/index.ts',
    'react/index': 'src/react/index.ts',
  },
  format: ['esm'],
  target: 'es2022',
  dts: true,
  sourcemap: true,
  splitting: true,
  clean: true,
  external: ['gsap', 'react'],
  // The React entry keeps its own 'use client' directive from src/react/index.ts.
});
