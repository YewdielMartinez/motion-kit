/*
 * `autoInit` for the site shell, used by production builds only (see astro.config.mjs: the build resolves
 * `@yewdiel21/motion-kit/auto` to this file when `scripts/docs-shell.ts` imports it).
 *
 * The kit's own `autoInit` statically imports the factory of every recipe and component (about 120 engines),
 * so any page that called it carried the whole kit. The shell only needs the recipes it uses itself
 * (header dock, footer title and stretch footer); every other `data-mk` name found on the page loads
 * the full `autoInit` on demand, so a demo page still starts all of its recipes.
 * Same contract as the kit's `autoInit`: returns a function that destroys what this call created.
 */
import { createDockPill, createFitText, createStretchFooter, ScrollTrigger } from '@yewdiel21/motion-kit';
import { parseOptions } from '@yewdiel21/motion-kit/auto';

type Instance = { destroy(): void };
type Factory = (el: HTMLElement, options: Record<string, unknown>) => Instance;

const factories: Record<string, Factory> = {
  'fit-text': createFitText as Factory,
  'stretch-footer': createStretchFooter as Factory,
  'dock-pill': createDockPill as Factory,
};
/** Measured text: wait for web fonts first (same list as the kit). */
const AFTER_FONTS = ['fit-text'];
const instances = new WeakMap<HTMLElement, Set<string>>();

export function autoInit(root: ParentNode = document): () => void {
  if (typeof window === 'undefined') return () => {};
  const created: Array<[HTMLElement, string, Instance]> = [];
  let cancelled = false;
  let disposeRest: (() => void) | null = null;

  const elements = [...root.querySelectorAll<HTMLElement>('[data-mk]')];
  if (root instanceof HTMLElement && root.matches('[data-mk]')) elements.unshift(root);

  const start = (el: HTMLElement, name: string) => {
    if (cancelled) return;
    const running = instances.get(el) ?? new Set<string>();
    if (running.has(name)) return;
    const instance = factories[name](el, parseOptions(el));
    running.add(name);
    instances.set(el, running);
    created.push([el, name, instance]);
  };

  const now: Array<[HTMLElement, string]> = [];
  const later: Array<[HTMLElement, string]> = [];
  let others = false;
  for (const el of elements) {
    for (const name of (el.dataset.mk ?? '').split(/\s+/).filter(Boolean)) {
      if (!(name in factories)) {
        others = true;
        continue;
      }
      (AFTER_FONTS.includes(name) ? later : now).push([el, name]);
    }
  }

  now.forEach(([el, name]) => start(el, name));
  if (later.length) {
    const fonts = document.fonts?.ready ?? Promise.resolve();
    void Promise.race([fonts, new Promise((resolve) => setTimeout(resolve, 1500))]).then(() => {
      later.forEach(([el, name]) => start(el, name));
      if (!cancelled) ScrollTrigger.refresh();
    });
  }

  if (others) {
    void import('./auto-full').then(({ autoInit: full, recipeNames }) => {
      if (cancelled) return;
      disposeRest = full(root, { only: recipeNames.filter((name) => !(name in factories)) });
    });
  }

  return () => {
    cancelled = true;
    disposeRest?.();
    for (const [el, name, instance] of created.reverse()) {
      instance.destroy();
      instances.get(el)?.delete(name);
    }
    created.length = 0;
  };
}
