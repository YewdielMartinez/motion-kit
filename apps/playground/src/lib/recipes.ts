import registry from '@yewdielmartinez/motion-kit/registry.json';

export interface RecipeInfo {
  name: string;
  description: string;
}

export const recipes: RecipeInfo[] = Object.entries(registry.recipes).map(([name, recipe]) => ({
  name,
  description: recipe.description,
}));
