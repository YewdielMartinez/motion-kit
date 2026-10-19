import type { ComponentType } from 'react';

// Demos written as src/demos/<name>/React.tsx (the layout `pnpm new component` creates).
// Collected here so the page hydrates one static island and picks the demo by name.
const modules = import.meta.glob<{ default: ComponentType }>('./*/React.tsx', { eager: true });

export const hasFolderReactDemo = (name: string) => `./${name}/React.tsx` in modules;

export default function FolderReactDemo({ name }: { name: string }) {
  const Demo = modules[`./${name}/React.tsx`]?.default;
  return Demo ? <Demo /> : null;
}
