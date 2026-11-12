// TEMPORARY (perf measurement): resolve the kit's JS entries to src instead of dist. Delete after use.
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { fileURLToPath } from 'node:url';

const src = (p) => fileURLToPath(new URL(`../../packages/motion-kit/src/${p}`, import.meta.url));

export default defineConfig({
  integrations: [react()],
  vite: {
    resolve: {
      alias: [
        { find: /^@yewdiel21\/motion-kit$/, replacement: src('index.ts') },
        { find: /^@yewdiel21\/motion-kit\/elements$/, replacement: src('elements/index.ts') },
        { find: /^@yewdiel21\/motion-kit\/auto$/, replacement: src('auto/index.ts') },
        { find: /^@yewdiel21\/motion-kit\/theme$/, replacement: src('theme/index.ts') },
        { find: /^@yewdiel21\/motion-kit\/css\/fonts$/, replacement: src('css/fonts.css') },
      ],
    },
  },
});
