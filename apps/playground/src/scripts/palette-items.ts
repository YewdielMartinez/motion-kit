import type { CommandItem } from '@yewdiel21/motion-kit';
import { catalogueEntries, categories } from '../lib/catalogue';
import { PORTFOLIO_URL, releases } from '../lib/releases';

/**
 * The site palette's items. A module of its own, imported when the palette is first needed: the catalogue and the
 * changelog are most of the shell's weight, and no page needs them before someone searches.
 */
export function paletteItems(): CommandItem[] {
  const catLabels = new Map(categories.map(cat => [cat.id, cat.label]));
  return [
    { id: 'page:home', label: 'Inicio · Presentación', group: 'Documentación', href: '/', keywords: ['home', 'landing', 'inicio'] },
    { id: 'page:all', label: `Todos los componentes (${catalogueEntries.length})`, group: 'Documentación', href: '/components/', keywords: ['catalogo', 'componentes'] },
    { id: 'page:guide', label: 'Guía Vanilla y React', group: 'Documentación', href: '/getting-started/', keywords: ['instalacion', 'cli', 'astro', 'nextjs'] },
    { id: 'page:design', label: 'Línea de diseño', group: 'Documentación', href: '/design/', keywords: ['tokens', 'oled', 'material', 'curvas'] },
    { id: 'page:releases', label: 'Versiones y Changelog', group: 'Documentación', href: '/releases/', keywords: ['version', 'notas', 'cambios'] },
    { id: 'page:portfolio', label: 'Portfolio de Yewdiel Medina ↗', group: 'Enlaces', href: PORTFOLIO_URL, keywords: ['autor', 'portfolio'] },
    ...catalogueEntries.map(entry => ({
      id: entry.name,
      label: entry.name,
      group: catLabels.get(entry.category) ?? 'Componentes',
      href: `/${entry.name}/`,
      keywords: [entry.description, entry.since],
    })),
    ...releases.slice(0, 6).map(rel => ({
      id: `rel:${rel.version}`,
      label: `v${rel.version} — ${rel.title}`,
      group: 'Versiones',
      href: `/releases/#v-${rel.version.replace(/\./g, '-')}`,
      keywords: [rel.summary],
    })),
  ];
}
