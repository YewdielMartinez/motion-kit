/** Attributes the recipes write themselves or use for children; never options. */
const RESERVED = new Set([
  '',
  'ready',
  'inview',
  'carousel',
  'open',
  'card',
  'slide',
  'toggle',
  'item',
  'phantom',
  'footerTitle',
  'tab',
  'indicator',
  'chevron',
  'text',
  'role',
  'motion',
  'veil',
  'swatch',
  'part',
  'sorting',
  'sortableGroup',
  'sortableLocked',
  'cascade',
  'on',
  'tone',
  'cursorZone',
  'hidden',
  'pressed',
  'parallaxTarget',
  'spread',
  'expanded',
  'settled',
  'mode',
  'active',
  'islandToggle',
  'islandPanel',
  'islandItem',
  'islandClose',
  'reelTrack',
  'reelCopy',
  'dragging',
  'dockItem',
]);

const coerce = (value: string): unknown => {
  if (value === '' || value === 'true') return true;
  if (value === 'false') return false;
  if (/^-?\d*\.?\d+$/.test(value)) return Number(value);
  return value;
};

/**
 * `data-mk-<option>` attributes → options object.
 * `data-mk-throw-boost="2.5"` → `{ throwBoost: 2.5 }`, `data-mk-trigger="load"` → `{ trigger: 'load' }`.
 */
export function parseOptions(el: HTMLElement): Record<string, unknown> {
  const options: Record<string, unknown> = {};
  for (const [key, raw] of Object.entries(el.dataset)) {
    if (!key.startsWith('mk') || key.length === 2) continue;
    const name = key.charAt(2).toLowerCase() + key.slice(3);
    if (RESERVED.has(name)) continue;
    options[name] = coerce(raw ?? '');
  }
  return options;
}
