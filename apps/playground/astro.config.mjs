// @ts-check
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

const kitSrc = (file) => fileURLToPath(new URL(`../../packages/motion-kit/src/${file}`, import.meta.url));

/**
 * Production builds resolve the kit from its sources instead of `dist`.
 *
 * `dist` is code-split by tsup into a handful of shared chunks, the largest one a single 700 KB module that
 * holds every engine. A bundler cannot drop part of a module that has top-level side effects, so every page
 * and every preview iframe carried the whole kit (about 1.4 MB of JS parsed and run per page). From the
 * sources each component is its own module and `sideEffects: ["**\/*.css"]` lets Rollup drop whatever a page
 * does not import. The stylesheets still come from `dist/css`. `astro dev` keeps using `dist`.
 */
const kitFromSource = {
  name: 'motion-kit-from-source',
  apply: 'build',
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
};

export default defineConfig({
  integrations: [react()],
  vite: { plugins: [kitFromSource] },
});
