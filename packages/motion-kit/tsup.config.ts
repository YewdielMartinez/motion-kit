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

// The public entry points (the `exports` of package.json); only these get type declarations.
const publicEntries = {
  index: 'src/index.ts',
  'auto/index': 'src/auto/index.ts',
  'react/index': 'src/react/index.ts',
  'elements/index': 'src/elements/index.ts',
  'theme/index': 'src/theme/index.ts',
  'theme/generate': 'src/theme/generate.ts',
  'gl/index': 'src/gl/index.ts',
};

// One build with shared chunks, so every entry (`motion-kit`, `/react`, `/elements`,
// `/theme`…) shares a single copy of the core (one ticker, one pointer listener,
// one registration, one theme state).
//
// Every source module is an entry too. esbuild groups code by the set of entries that reach it, so with only the
// public entries all the engines landed in one shared chunk (~1.2 MB): an app's bundler cannot split one file
// between routes, so whatever any page used ended up in the first load. With one entry per module each engine is
// its own small file, the app's bundler puts each where it is used, and there is still one copy of every module.
export default defineConfig({
  entry: ['src/**/*.ts', 'src/**/*.tsx'],
  format: ['esm'],
  target: 'es2022',
  dts: { entry: publicEntries },
  sourcemap: false,
  splitting: true,
  clean: true,
  plugins: [pureAnnotations],
  external: ['gsap', 'react', '@material/material-color-utilities'],
  // The React entry keeps its own 'use client' directive from src/react/index.ts.
});
