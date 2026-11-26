import { SIGNATURE_LINEAR } from '../core/curves';
import { reduced } from '../core/reduced';
import { TIMING } from '../core/timing';

/*
 * Helpers shared by surfaces (dialogs, menus): opening a <dialog> with a
 * fallback where showModal is missing, the backdrop tint, and an inert visual
 * copy (ghost) that plays a close while the real element is already gone.
 */

/** A computed colour with no alpha: `transparent`, `rgba(…, 0)` or `color(… / 0)`. */
export const transparentColor = (color: string) =>
  !color || color === 'transparent' || /,\s*0\)$/.test(color) || /\/\s*0\)$/.test(color);

type DialogLike = HTMLElement & Partial<Pick<HTMLDialogElement, 'showModal' | 'show' | 'close'>>;

/** Open a <dialog> modally (or not). Falls back to the `open` attribute. */
export function openModal(dialog: DialogLike, modal = true) {
  if (dialog.hasAttribute('open')) return;
  if (modal && typeof dialog.showModal === 'function') dialog.showModal();
  else if (typeof dialog.show === 'function') dialog.show();
  else dialog.setAttribute('open', '');
}

export function closeModal(dialog: DialogLike) {
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
}

/**
 * Fade a modal <dialog>'s ::backdrop in (tint: 0.5 s on the signature
 * curve) or out (linear). Resolves at once without the Web Animations API.
 */
export function fadeBackdrop(dialog: HTMLElement, direction: 'in' | 'out'): Promise<void> {
  if (typeof dialog.animate !== 'function' || reduced()) return Promise.resolve();
  try {
    const animation = dialog.animate(direction === 'in' ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], {
      duration: (direction === 'in' ? TIMING.dialog.backdrop : TIMING.dialog.close) * 1000,
      easing: direction === 'in' ? SIGNATURE_LINEAR : 'linear',
      fill: direction === 'out' ? 'forwards' : 'none',
      pseudoElement: '::backdrop',
    });
    return animation.finished.then(
      () => undefined,
      () => undefined,
    );
  } catch {
    return Promise.resolve();
  }
}

/**
 * An inert visual copy of `surface`, fixed over the place it occupies now and not
 * yet in the document (null when it has no size). A picture, not a second form:
 * no ids, labels, names or roles to collide with the page.
 */
/** A fixed copy of a modal's backdrop (tint and blur), for a closing ghost to fade with. Not appended. */
export function backdropVeil(surface: HTMLElement): HTMLElement {
  const backdrop = getComputedStyle(surface, '::backdrop');
  // A zero blur is no blur: a backdrop-filter of blur(0px) still costs a filtered layer every frame.
  const filter = !backdrop.backdropFilter || /^blur\(0(px)?\)$/.test(backdrop.backdropFilter.trim()) ? 'none' : backdrop.backdropFilter;
  const veil = document.createElement('div');
  veil.setAttribute('aria-hidden', 'true');
  veil.dataset.mkVeil = '';
  Object.assign(veil.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '2147483645',
    background: backdrop.background || backdrop.backgroundColor,
    backdropFilter: filter,
    pointerEvents: 'none',
  });
  return veil;
}

/**
 * The custom properties (`--mk-*`) an app set on the surface or on an ancestor below <body> (inline or in a rule
 * that matches one of them). The copy of a closing surface lives in <body>, so it would lose them.
 */
const variableCache = new WeakMap<HTMLElement, { sheets: number; key: string; names: string[] }>();

/** variablesAbove, kept per surface until the page's style sheets or the surface's class chain change. */
function cachedVariablesAbove(surface: HTMLElement): string[] {
  let key = '';
  for (let element: Element | null = surface; element && element !== document.body; element = element.parentElement) key += `${element.className}|`;
  const sheets = document.styleSheets.length;
  const cached = variableCache.get(surface);
  if (cached && cached.sheets === sheets && cached.key === key) return cached.names;
  const names = variablesAbove(surface);
  variableCache.set(surface, { sheets, key, names });
  return names;
}

function variablesAbove(surface: HTMLElement): string[] {
  const chain: Element[] = [];
  for (let element: Element | null = surface; element && element !== document.body && element !== document.documentElement; element = element.parentElement) chain.push(element);
  const names = new Set<string>();
  for (const element of chain) {
    const inline = (element as HTMLElement).style;
    if (inline) for (let i = 0; i < inline.length; i += 1) if (inline[i].startsWith('--mk-')) names.add(inline[i]);
  }
  const visit = (rules: CSSRuleList) => {
    for (const rule of Array.from(rules)) {
      const style = (rule as CSSStyleRule).style;
      if (style && typeof (rule as CSSStyleRule).selectorText === 'string') {
        const own: string[] = [];
        for (let i = 0; i < style.length; i += 1) if (style[i].startsWith('--mk-')) own.push(style[i]);
        if (own.length && chain.some((element) => {
          try {
            return element.matches((rule as CSSStyleRule).selectorText);
          } catch {
            return false;
          }
        })) for (const name of own) names.add(name);
      }
      const inner = (rule as CSSGroupingRule).cssRules;
      if (inner) visit(inner);
    }
  };
  if (typeof document !== 'undefined' && chain.length) {
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        visit(sheet.cssRules);
      } catch {
        // A cross-origin sheet cannot be read.
      }
    }
  }
  return [...names];
}

export function ghostOf(surface: HTMLElement): HTMLElement | null {
  const rect = surface.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;
  const style = getComputedStyle(surface);
  const ghost = document.createElement('div');
  ghost.className = surface.className;
  for (const name of cachedVariablesAbove(surface)) {
    const value = style.getPropertyValue(name);
    if (value) ghost.style.setProperty(name, value);
  }
  // These selectors define the surface's height, corners and part layout.
  for (const name of ['data-mk-placement', 'data-mk-drawer', 'data-mk-variant', 'data-mk-density', 'data-mk-dividers']) {
    const value = surface.getAttribute(name);
    if (value !== null) ghost.setAttribute(name, value);
  }
  ghost.innerHTML = surface.innerHTML;
  // The markup carries attributes, not what was typed or chosen since: copy the live values too.
  const live = surface.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('input, textarea, select');
  ghost.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('input, textarea, select').forEach((copy, i) => {
    const source = live[i];
    if (!source) return;
    if (copy instanceof HTMLSelectElement) copy.selectedIndex = (source as HTMLSelectElement).selectedIndex;
    else copy.value = source.value;
    if (copy instanceof HTMLInputElement && source instanceof HTMLInputElement) copy.checked = source.checked;
  });
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  ghost.dataset.mkGhost = '';
  const strip = ['id', 'for', 'name', 'aria-labelledby', 'aria-describedby', 'aria-label', 'role'];
  for (const element of ghost.querySelectorAll(strip.map((name) => `[${name}]`).join(','))) {
    for (const name of strip) element.removeAttribute(name);
  }
  for (const label of ghost.querySelectorAll('label')) {
    const span = document.createElement('span');
    span.className = label.className;
    span.append(...label.childNodes);
    label.replaceWith(span);
  }
  Object.assign(ghost.style, {
    position: 'fixed',
    inset: 'auto',
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    margin: '0',
    display: style.display === 'none' ? 'flex' : style.display,
    flexDirection: style.flexDirection,
    zIndex: '2147483646',
    pointerEvents: 'none',
  });
  return ghost;
}
