import { gsap, EASE, Flip, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { TIMING } from '../../core/timing';
import { inert, type Instance } from '../../core/types';

/*
 * Breadcrumb: the path to the current page as an ordered list in a
 * <nav aria-label>; the last item is the page itself (aria-current="page").
 * When the items do not fit (or pass maxItems) the middle ones fold into a
 * "…" button; pressing it shows them in place, flowing in from the left
 * (blur 16 → 0, 40 ms apart) while the rest glides to make room. setItems()
 * keeps the shared start of the path: the items that stay glide to their new
 * place (layout reflow), new ones grow in, and the old current page turns into
 * a link. Links underline from the left on hover; activating one emits a
 * cancelable mk:navigate (onNavigate) before the browser follows it.
 */

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface BreadcrumbOptions {
  /** The path; without it, the authored <ol> or <a>/<span> children are read. */
  items?: BreadcrumbItem[];
  /** Accessible name of the navigation (default 'Ruta de navegación'). */
  label?: string;
  /** 'auto' (default) folds the middle when it does not fit; a number keeps at most that many items. */
  maxItems?: number | 'auto';
  /** Called before following a link; event.preventDefault() keeps the browser where it is (SPA routing). */
  onNavigate?: (item: BreadcrumbItem, index: number, event: Event) => void;
}

export interface BreadcrumbInstance extends Instance {
  setItems(items: BreadcrumbItem[]): void;
  readonly items: BreadcrumbItem[];
}

const readAuthored = (root: HTMLElement): BreadcrumbItem[] =>
  [...root.querySelectorAll<HTMLElement>('li, :scope > a, :scope > span')]
    .map((element) => {
      const link = element.matches('a') ? (element as HTMLAnchorElement) : element.querySelector<HTMLAnchorElement>('a');
      return { label: (link ?? element).textContent?.trim() ?? '', href: link?.getAttribute('href') ?? undefined };
    })
    .filter((item) => item.label);

/** A crumb is the same one at the same place with the same label (a current page that turns into a link stays). */
const key = (item: BreadcrumbItem, index: number) => `${index}:${item.label}`;

export function createBreadcrumb(root: HTMLElement | null, options: BreadcrumbOptions = {}): BreadcrumbInstance {
  if (!root) return inert({ setItems() {}, items: [] });
  registerMotion();
  const scope = createScope();
  let items = (options.items ?? readAuthored(root)).map((item) => ({ ...item }));
  const maxItems = typeof options.maxItems === 'number' && options.maxItems >= 2 ? Math.floor(options.maxItems) : 'auto';
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };

  // Authored markup stays in the DOM but out of sight; the engine draws its own list.
  const authored = [...root.childNodes];
  const holder = document.createElement('div');
  holder.hidden = true;
  holder.append(...authored);
  const nav = document.createElement('nav');
  nav.dataset.mkBreadcrumbNav = '';
  nav.setAttribute('aria-label', options.label ?? 'Ruta de navegación');
  const list = document.createElement('ol');
  list.dataset.mkBreadcrumbList = '';
  nav.append(list);
  root.append(nav);
  scope.add(() => {
    for (const effect of effects) effect.kill();
    effects.clear();
    nav.remove();
    root.append(...holder.childNodes);
  });
  scope.attr(root, 'data-mk-ready', '');

  /**
   * The items that stay glide to their new place (layout reflow spring); the new ones come in from the side of
   * travel out of a blur (from the left when the folded middle opens, from the right when the path grows).
   */
  const reflow = (change: () => void, from: 'left' | 'right') => {
    const crumbs = () => [...list.querySelectorAll<HTMLElement>('[data-mk-crumb]')];
    if (reduced()) return change();
    const state = Flip.getState(crumbs());
    change();
    keep(
      Flip.from(state, {
        targets: crumbs(),
        duration: TIMING.layoutTravel,
        ease: EASE.layoutReflow,
        onEnter: (entering) =>
          gsap.fromTo(
            entering,
            { opacity: 0, x: from === 'left' ? -12 : 12, filter: 'blur(8px)' },
            { opacity: 1, x: 0, filter: 'blur(0px)', duration: 0.35, stagger: 0.04, ease: 'power2.out', clearProps: 'opacity,transform,filter' },
          ),
      }),
    );
  };

  /** Fold the middle when collapsed: which indexes are hidden. */
  let expanded = false;
  let hidden: number[] = [];

  const crumb = (item: BreadcrumbItem, index: number) => {
    const li = document.createElement('li');
    li.dataset.mkCrumb = '';
    li.dataset.flipId = key(item, index);
    const last = index === items.length - 1;
    if (last) {
      const span = document.createElement('span');
      span.dataset.mkCrumbCurrent = '';
      span.setAttribute('aria-current', 'page');
      span.textContent = item.label;
      li.append(span);
    } else if (item.href !== undefined) {
      const link = document.createElement('a');
      link.dataset.mkCrumbLink = '';
      link.href = item.href;
      link.dataset.mkIndex = String(index);
      link.textContent = item.label;
      li.append(link);
    } else {
      const span = document.createElement('span');
      span.dataset.mkCrumbText = '';
      span.textContent = item.label;
      li.append(span);
    }
    return li;
  };

  const more = () => {
    const li = document.createElement('li');
    li.dataset.mkCrumb = '';
    li.dataset.flipId = 'more';
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.mkCrumbMore = '';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', hidden.length === 1 ? 'Mostrar 1 nivel oculto' : `Mostrar ${hidden.length} niveles ocultos`);
    button.textContent = '…';
    li.append(button);
    return li;
  };

  const render = () => {
    const nodes: HTMLElement[] = [];
    items.forEach((item, index) => {
      if (hidden.includes(index)) {
        if (index === hidden[0]) nodes.push(more());
        return;
      }
      nodes.push(crumb(item, index));
    });
    list.replaceChildren(...nodes);
    nav.toggleAttribute('data-mk-expanded', expanded);
  };

  /** The middle indexes to fold, keeping the first item and the last `keepEnd`. */
  const fold = (keepEnd: number) => {
    const end = Math.max(1, items.length - keepEnd);
    return Array.from({ length: Math.max(0, end - 1) }, (_, i) => i + 1);
  };

  const fits = () => list.scrollWidth <= list.clientWidth + 1;

  const layout = () => {
    if (expanded || items.length <= 2) {
      hidden = [];
      render();
      return;
    }
    if (maxItems !== 'auto') {
      hidden = items.length > maxItems ? fold(maxItems - 1) : [];
      render();
      return;
    }
    // Fold from the middle until the row fits with the current page whole (jsdom has no layout: it always fits);
    // only when even the shortest fold is too long does the current page ellipsize.
    nav.setAttribute('data-mk-measuring', '');
    hidden = [];
    render();
    for (let keepEnd = items.length - 2; keepEnd >= 1 && !fits(); keepEnd--) {
      hidden = fold(keepEnd);
      render();
    }
    nav.removeAttribute('data-mk-measuring');
  };

  scope.on(list, 'click', (event) => {
    const target = event.target as Element | null;
    if (target?.closest('[data-mk-crumb-more]')) {
      const shown = hidden.map((index) => key(items[index]!, index));
      reflow(() => {
        expanded = true;
        hidden = [];
        render();
      }, 'left');
      // The button is gone: the focus moves to the first level it revealed.
      const first = [...list.querySelectorAll<HTMLElement>('[data-mk-crumb]')].find((li) => shown.includes(li.dataset.flipId ?? ''));
      first?.querySelector<HTMLElement>('a')?.focus();
      return;
    }
    const link = target?.closest<HTMLAnchorElement>('a[data-mk-crumb-link]');
    if (!link) return;
    const index = Number(link.dataset.mkIndex);
    const item = items[index]!;
    options.onNavigate?.(item, index, event);
    const navigate = new CustomEvent('mk:navigate', { bubbles: true, cancelable: true, detail: { item, index } });
    if (!root.dispatchEvent(navigate)) event.preventDefault();
  });

  if (typeof ResizeObserver === 'function') {
    let width = 0;
    scope.observe(
      new ResizeObserver(() => {
        const next = nav.clientWidth;
        if (Math.abs(next - width) < 1) return;
        width = next;
        if (!expanded) layout();
      }),
    ).observe(nav);
  }

  layout();

  return {
    setItems(next) {
      if (scope.disposed) return;
      reflow(() => {
        items = next.map((item) => ({ ...item }));
        expanded = false;
        layout();
      }, 'right');
    },
    get items() {
      return items.map((item) => ({ ...item }));
    },
    destroy: () => scope.dispose(),
  };
}
