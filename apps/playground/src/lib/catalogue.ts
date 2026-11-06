import { recipes, type RecipeInfo } from './recipes';
import { normalizeSearch } from './search';
import posters from './posters.json';

export type Category = 'all' | 'interface' | 'motion' | 'data' | 'inputs' | 'webgl';
export const categories: ReadonlyArray<{ id: Category; label: string }> = [
  { id: 'all', label: 'Todos' }, { id: 'interface', label: 'Interfaces' },
  { id: 'motion', label: 'Movimiento' }, { id: 'data', label: 'Datos' },
  { id: 'inputs', label: 'Formularios' }, { id: 'webgl', label: 'WebGL' },
];
const data = new Set(['chart', 'pie-chart', 'radar-chart', 'radial-chart', 'sankey-chart', 'heatmap-chart', 'chart-tooltip', 'stat-card', 'timeline', 'activity-feed', 'tree-view', 'file-explorer', 'json-viewer', 'virtual-list', 'data-table', 'editable-table']);
const inputs = new Set(['stepper', 'radio-group', 'equalizer-slider', 'temperature-slider', 'rating-scale', 'signature-pad', 'wheel-picker', 'bidirectional-slider', 'color-picker', 'color-area', 'color-field', 'color-slider', 'calendar', 'date-range-picker', 'date-time-picker', 'time-field', 'range-calendar', 'input-otp', 'range-slider', 'quantity', 'tag-input', 'multi-select', 'password-strength', 'credit-card', 'slot-picker', 'questionnaire', 'stretch-slider', 'slide-confirm', 'glass-switch', 'lens-picker']);
const featured = ['ai-mascot', 'lens-picker', 'ambient-bar', 'fuse-button', 'liquid-glass', 'voice-aura', 'blob-nav', 'branch-nav', 'magnify-dock', 'glow-card', 'slide-confirm', 'stretch-slider', 'fuse-button', 'glass-switch', 'fade-content', 'input-otp', 'credit-card', 'wheel-picker', 'stepper', 'radio-group', 'equalizer-slider', 'temperature-slider', 'notification-stack', 'handwriting-text', 'particle-button', 'magnetize-button', 'badge-button', 'morphing-page-dots', 'rating-scale', 'bento-grid', 'scroll-preview-dock', 'sticky-header', 'not-found', 'signature-pad', 'waveform-player', 'voice-message-bubble', 'drilldown-menu', 'wheel-picker', 'chart', 'add-to-cart', 'scroll-island', 'radial-chart', 'pill-button', 'toolbar', 'voice-dots', 'pie-chart', 'radar-chart', 'sankey-chart', 'heatmap-chart', 'orbit-menu', 'bidirectional-slider', 'command-search', 'dialog', 'spring-cards', 'color-picker', 'text-roll', 'data-table', 'calendar', 'like-button', 'popover', 'tabs', 'stat-card'];
const priority = new Map([...new Set(featured)].map((name, index) => [name, index]));
/** Demos with a poster in public/previews (scripts/posters.mjs); the others preview live. */
const withPoster = new Set<string>(posters);
export function categoryOf(entry: RecipeInfo): Category {
  if (entry.webgl) return 'webgl';
  if (entry.kind === 'recipe') return 'motion';
  if (data.has(entry.name)) return 'data';
  if (inputs.has(entry.name)) return 'inputs';
  return 'interface';
}
export const catalogueEntries = [...recipes]
  .sort((a, b) => (priority.get(a.name) ?? 999) - (priority.get(b.name) ?? 999) || a.name.localeCompare(b.name))
  .map(entry => ({ ...entry, category: categoryOf(entry), search: normalizeSearch(`${entry.name} ${entry.description}`), poster: withPoster.has(entry.name) }));
