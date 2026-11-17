// @ts-check
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { kitCss } from './scripts/kit-css.mjs';

const kitSrc = (file) => fileURLToPath(new URL(`../../packages/motion-kit/src/${file}`, import.meta.url));
const playgroundSrc = (file) => fileURLToPath(new URL(`./src/${file}`, import.meta.url));

/** Tag name -> element class, read from the kit's `ELEMENTS` map. */
const elementClasses = () => {
  const source = readFileSync(kitSrc('elements/index.ts'), 'utf8');
  return new Map([...source.matchAll(/^\s*'(mk-[a-z0-9-]+)':\s*(\w+),?\s*$/gm)].map((m) => [m[1], m[2]]));
};

/**
 * Production builds resolve the kit from its sources instead of `dist`.
 *
 * `dist` is code-split by tsup into a handful of shared chunks, the largest one a single 700 KB module that
 * holds every engine. A bundler cannot drop part of a module that has top-level side effects, so every page
 * and every preview iframe carried the whole kit (about 1.4 MB of JS parsed and run per page). From the
 * sources each component is its own module and `sideEffects: ["**\/*.css"]` lets Rollup drop whatever a page
 * does not import. The stylesheets still come from `dist/css`. `astro dev` keeps using `dist`.
 *
 * Two kit entry points list every component (`ELEMENTS` behind `defineElements`, and the factories behind
 * `autoInit`), so calling them pulls the whole kit back in. For the build only:
 *  - `defineElements(['mk-a', 'mk-b'])` with a literal list becomes direct `defineElement` calls
 *    on those element classes;
 *  - the `autoInit` of the site shell and of the doc pages (docs-shell.ts, [recipe].astro, design.astro) resolves
 *    to `src/lib/auto-lite.ts`, which starts the
 *    recipes of the shell itself and loads the full `autoInit` only when the page has other `data-mk` recipes.
 */
const kitFromSource = {
  name: 'motion-kit-from-source',
  // MK_KIT_FROM_DIST=1 builds the way the deploy did before this plugin existed (for before/after comparisons).
  apply: (_config, { command }) => command === 'build' && !process.env.MK_KIT_FROM_DIST,
  enforce: 'pre',
  config: () => ({
    resolve: {
      alias: [
        { find: /^@yewdiel21\/motion-kit$/, replacement: kitSrc('index.ts') },
        { find: /^@yewdiel21\/motion-kit\/react$/, replacement: kitSrc('react/index.ts') },
        { find: /^@yewdiel21\/motion-kit\/elements$/, replacement: kitSrc('elements/index.ts') },
        { find: /^@yewdiel21\/motion-kit\/theme$/, replacement: kitSrc('theme/index.ts') },
        { find: /^@yewdiel21\/motion-kit\/theme\/generate$/, replacement: kitSrc('theme/generate.ts') },
        { find: /^@yewdiel21\/motion-kit\/gl$/, replacement: kitSrc('gl/index.ts') },
        { find: /^@yewdiel21\/motion-kit\/auto$/, replacement: kitSrc('auto/index.ts') },
      ],
    },
  }),
  resolveId(source, importer) {
    if ((source === '@yewdiel21/motion-kit/auto' || source === kitSrc('auto/index.ts')) && importer && /(scripts[\\/]docs-shell\.ts|pages[\\/](\[recipe\]|design)\.astro)/.test(importer)) {
      return playgroundSrc('lib/auto-lite.ts');
    }
    return null;
  },
  transform(code, id) {
    // The published package declares `sideEffects: ["**/*.css"]`; Vite only applies that to resolved packages,
    // so say it for the kit sources the alias points at. Without it every engine that has a top-level
    // statement stays in the graph even when nothing it exports is used.
    if (/packages[\\/]motion-kit[\\/]src[\\/].*\.tsx?$/.test(id)) return { code, map: null, moduleSideEffects: false };
    if (!code.includes('defineElements([') || /node_modules/.test(id)) return null;
    const classes = elementClasses();
    const used = new Set();
    let changed = false;
    const out = code.replace(/\bdefineElements\(\s*\[([^\]]*)\]\s*\)/g, (whole, list) => {
      const tags = [...list.matchAll(/(['"])(mk-[a-z0-9-]+)\1/g)].map((m) => m[2]);
      const rest = list.replace(/(['"])(mk-[a-z0-9-]+)\1/g, '').replace(/[\s,]/g, '');
      if (!tags.length || rest || tags.some((tag) => !classes.has(tag))) return whole;
      changed = true;
      tags.forEach((tag) => used.add(tag));
      return `(${tags.map((tag) => `__mkDefine('${tag}', __mk_${classes.get(tag)})`).join(', ')})`;
    });
    if (!changed) return null;
    const imports = [
      `import { defineElement as __mkDefine } from ${JSON.stringify(kitSrc('elements/base.ts'))};`,
      `import { ${[...used].map((tag) => `${classes.get(tag)} as __mk_${classes.get(tag)}`).join(', ')} } from '@yewdiel21/motion-kit/elements';`,
    ].join('\n');
    return { code: `${imports}\n${out}`, map: null };
  },
};

export default defineConfig({
  integrations: [react(), kitCss()],
  vite: { plugins: [kitFromSource] },
});
