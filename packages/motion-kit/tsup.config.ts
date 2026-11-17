import { defineConfig, type Plugin } from 'tsup';

// A module-level `const X = forwardRef(...)` or `createContext(...)` is a call, so a bundler cannot prove it
// is unused and keeps it, together with every engine the component imports (one `<SlotText>` pulled in the
// whole kit: ~340 KB minified instead of ~107 KB). React's calls are pure, so each one is annotated in the
// output, only at the top level of a chunk (column 0): the annotation lets an app's bundler drop the ones it
// never imports. Nothing else changes in the emitted code.
const PURE = /^((?:var|let|const)\s+[\w$]+\s*=\s*)((?:forwardRef|createContext|memo|lazy)\d*|Object\.freeze)\(/gm;
const pureAnnotations: Plugin = {
  name: 'mk-pure-annotations',
  renderChunk(code) {
    return { code: code.replace(PURE, '$1/* @__PURE__ */ $2(') };
  },
};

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
  plugins: [pureAnnotations],
  external: ['gsap', 'react', '@material/material-color-utilities'],
  // The React entry keeps its own 'use client' directive from src/react/index.ts.
});
