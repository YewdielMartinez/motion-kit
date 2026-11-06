/* What the fuse/split engine and the bloom engine share. */

export const ICONS = {
  spinner: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="40 14" data-mk-fuse-spinner/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" data-mk-fuse-draw/>',
  cross: '<path d="M7.5 7.5l9 9M16.5 7.5l-9 9" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" data-mk-fuse-draw/>',
} as const;

export const VARS = {
  surfaceColor: '--mk-fuse-surface',
  primaryColor: '--mk-fuse-primary',
  textColor: '--mk-fuse-text',
  primaryTextColor: '--mk-fuse-on-primary',
  successColor: '--mk-fuse-success',
  panelColor: '--mk-fuse-panel',
  itemColor: '--mk-fuse-item',
  warnColor: '--mk-fuse-warn',
} as const;

export const finite = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback);
export const isPromise = (value: unknown): value is PromiseLike<unknown> => !!value && typeof (value as PromiseLike<unknown>).then === 'function';
