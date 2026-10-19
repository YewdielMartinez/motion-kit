import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * Siena's header contrast: sections say what they are (data-mk-tone="light" or
 * "dark"); the section crossing the top 10 % of the screen gives its tone to
 * the header (data-mk-on), and the page's CSS turns the logo and links dark on
 * light sections and light on dark ones.
 */

export interface ContrastOptions {
  /** Sections to watch (default [data-mk-tone]). */
  sections?: string;
  /** Attribute written on the target (default data-mk-on). */
  attribute?: string;
}

export interface ContrastInstance extends Instance {
  readonly tone: string | null;
}

export function createContrast(target: HTMLElement | null, options: ContrastOptions = {}): ContrastInstance {
  if (!target) {
    warnOnce('contrast: missing element');
    return inert({ tone: null });
  }
  const { sections = '[data-mk-tone]', attribute = 'data-mk-on' } = options;
  const scope = createScope();
  const watched = [...document.querySelectorAll<HTMLElement>(sections)];
  // Under the band, in the order they came in: the newest wins.
  const under = new Set<HTMLElement>();
  let tone: string | null = target.getAttribute(attribute);

  const apply = () => {
    const current = [...under].at(-1);
    if (!current) return;
    tone = current.dataset.mkTone ?? null;
    scope.attr(target, attribute, tone);
  };

  if (typeof IntersectionObserver === 'function' && watched.length) {
    const observer = scope.observe(
      new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const section = entry.target as HTMLElement;
            under.delete(section);
            if (entry.isIntersecting) under.add(section);
          }
          apply();
        },
        { rootMargin: '0% 0% -90% 0%', threshold: 0 },
      ),
    );
    for (const section of watched) observer.observe(section);
  }
  target.dataset.mkReady = '';

  return {
    get tone() {
      return tone;
    },
    destroy() {
      scope.dispose();
      delete target.dataset.mkReady;
    },
  };
}
