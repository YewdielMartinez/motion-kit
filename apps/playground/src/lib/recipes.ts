import registry from '../../../../packages/motion-kit/registry.json' with { type: 'json' };

export type EntryKind = 'recipe' | 'component' | 'controls' | 'effects';

export interface RecipeInfo {
  name: string;
  kind: EntryKind;
  description: string;
  since: string;
  webgl: boolean;
}

/** Every registry entry (recipes, components, controls); each gets a playground page. */
export const recipes: RecipeInfo[] = Object.entries(registry.entries).map(([name, entry]) => ({
  name,
  kind: entry.kind as EntryKind,
  description: entry.description,
  since: entry.since,
  webgl: entry.files.some((file) => file.startsWith('gl/')),
}));

export const KIND_TITLES: Record<EntryKind, string> = {
  recipe: 'Recetas',
  component: 'Componentes',
  controls: 'Controles',
  effects: 'Efectos',
};
