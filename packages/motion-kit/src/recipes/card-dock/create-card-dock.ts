import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { TIMING } from '../../core/timing';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * iyo.ai's product dock: a stack of glass cards where the ones behind the front
 * card drop 90 % / 180 % / 270 % and shrink to .93 / .87 / .8. Hover or focus
 * spreads them out (0.8 s, cubic-bezier(.48,.01,0,1.08)), the card under the
 * pointer grows and its name slides out; leaving stacks them again (0.64 s).
 * The motion is CSS (card-dock.css); this adds the 1.6 s spread on load, the
 * first tap on touch tablets, Escape / outside click and manual control.
 */

export interface CardDockOptions {
  /** Milliseconds the cards stay spread out on load before stacking (iyo: 1600; 0 skips it). */
  intro?: number;
}

export interface CardDockInstance extends Instance {
  expand(): void;
  collapse(): void;
  readonly expanded: boolean;
}

const TABLET_TOUCH = '(min-width: 768px) and (max-width: 1024px) and (hover: none)';

export function createCardDock(root: HTMLElement | null, options: CardDockOptions = {}): CardDockInstance {
  if (!root) {
    warnOnce('card-dock: missing element');
    return inert({ expand() {}, collapse() {}, expanded: false });
  }
  const t = TIMING.cardDock;
  const intro = Math.max(0, options.intro ?? t.intro);
  const scope = createScope();
  let expanded = false;
  let resizeTimer: ReturnType<typeof setTimeout> | undefined;

  const set = (name: string, on: boolean) => scope.attr(root, name, on ? '' : null);
  const expand = () => {
    if (scope.disposed) return;
    expanded = true;
    set('data-mk-expanded', true);
  };
  const collapse = () => {
    if (scope.disposed) return;
    expanded = false;
    set('data-mk-expanded', false);
  };
  const settle = () => {
    set('data-mk-spread', false);
    set('data-mk-settled', true);
  };
  // Checked on each tap, so a window resized into the tablet range works too.
  const tablet = () => typeof matchMedia === 'function' && matchMedia(TABLET_TOUCH).matches;

  if (intro > 0 && !reduced()) {
    set('data-mk-spread', true);
    scope.timeout(settle, intro);
  } else settle();

  // Touch tablets have no hover: the first tap opens the stack, the next one follows the link.
  scope.on(
    root,
    'click',
    (event) => {
      if (expanded || !tablet()) return;
      event.preventDefault();
      event.stopPropagation();
      expand();
    },
    true,
  );
  scope.on(document, 'click', (event) => {
    if (expanded && !root.contains(event.target as Node)) collapse();
  });
  scope.on(document, 'keydown', (event) => {
    if (expanded && (event as KeyboardEvent).key === 'Escape') collapse();
  });
  scope.on(window, 'resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!tablet()) collapse();
    }, t.resizeDebounce);
  });
  scope.add(() => clearTimeout(resizeTimer));
  scope.attr(root, 'data-mk-ready', '');

  return {
    expand,
    collapse,
    get expanded() {
      return expanded;
    },
    destroy: () => scope.dispose(),
  };
}
