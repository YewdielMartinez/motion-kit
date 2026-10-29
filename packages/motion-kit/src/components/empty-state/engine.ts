import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { press } from '../../motion/micro';

/*
 * Empty state: an illustration, a title, a line of help and actions for a
 * place with nothing in it yet (no results, an empty inbox, an error). The
 * illustrations are inline SVG on the theme's colours. When it scrolls into
 * view the illustration pops in (scale .85, blur 12 → 0, .6 s, pop curve) and
 * the text and actions flow in after it (12 px, blur 8, 60 ms apart); then a
 * gentle idle motion runs (the envelope floats, the magnifier circles, the page
 * peeks out of the folder, the warning breathes, the sparkles twinkle), paused
 * while it is off screen. update() swaps the content with a blur cross-fade.
 * Authored content is kept; the illustration is added before it.
 */

export type EmptyIllustration = 'inbox' | 'search' | 'folder' | 'error' | 'success' | 'none';

export interface EmptyAction {
  id: string;
  label: string;
  /** primary (default for the first) or secondary. */
  variant?: 'primary' | 'secondary';
  /** A link instead of a button. */
  href?: string;
}

export interface EmptyStateOptions {
  illustration?: EmptyIllustration;
  title?: string;
  description?: string;
  actions?: EmptyAction[];
  /** The illustration's idle motion (default true). */
  loop?: boolean;
  onAction?: (id: string, event: MouseEvent) => void;
}

export interface EmptyStateInstance extends Instance {
  update(next: Pick<EmptyStateOptions, 'illustration' | 'title' | 'description' | 'actions'>): void;
}

const INK = 'stroke="var(--mk-empty-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"';

const ART: Record<Exclude<EmptyIllustration, 'none'>, string> = {
  inbox: `<ellipse data-mk-part="shadow" cx="80" cy="108" rx="40" ry="5" fill="var(--mk-empty-shadow)"/>
<path d="M36 66h22l6 10h32l6-10h22v24a8 8 0 0 1-8 8H44a8 8 0 0 1-8-8z" fill="var(--mk-empty-fill)" ${INK}/>
<g data-mk-part="float"><rect x="55" y="22" width="50" height="36" rx="7" fill="var(--mk-empty-card)" ${INK}/><path d="M58 27l22 16 22-16" fill="none" stroke="var(--mk-empty-accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></g>
<g data-mk-part="twinkle" fill="var(--mk-empty-accent)"><path d="M122 20l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><circle cx="38" cy="40" r="3"/><circle cx="128" cy="52" r="2"/></g>`,
  search: `<ellipse data-mk-part="shadow" cx="80" cy="108" rx="40" ry="5" fill="var(--mk-empty-shadow)"/>
<rect x="44" y="18" width="62" height="80" rx="9" fill="var(--mk-empty-card)" ${INK}/>
<path d="M56 36h38M56 48h30M56 60h34M56 72h22" fill="none" stroke="var(--mk-empty-fill-ink)" stroke-width="4" stroke-linecap="round"/>
<g data-mk-part="orbit"><circle cx="100" cy="66" r="15" fill="var(--mk-empty-soft)" ${INK}/><path d="M111 77l13 13" fill="none" ${INK} stroke-width="5"/></g>
<g data-mk-part="twinkle" fill="var(--mk-empty-accent)"><path d="M30 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><circle cx="130" cy="34" r="2.5"/></g>`,
  folder: `<ellipse data-mk-part="shadow" cx="80" cy="108" rx="44" ry="5" fill="var(--mk-empty-shadow)"/>
<path d="M34 40a8 8 0 0 1 8-8h22l8 8h46a8 8 0 0 1 8 8v42a8 8 0 0 1-8 8H42a8 8 0 0 1-8-8z" fill="var(--mk-empty-fill)" ${INK}/>
<g data-mk-part="peek"><rect x="52" y="30" width="56" height="44" rx="5" fill="var(--mk-empty-card)" ${INK}/><path d="M62 44h30M62 54h20" fill="none" stroke="var(--mk-empty-accent)" stroke-width="3" stroke-linecap="round"/></g>
<path d="M34 58h92v32a8 8 0 0 1-8 8H42a8 8 0 0 1-8-8z" fill="var(--mk-empty-soft)" ${INK}/>
<g data-mk-part="twinkle" fill="var(--mk-empty-accent)"><path d="M130 24l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><circle cx="28" cy="30" r="2.5"/></g>`,
  error: `<ellipse data-mk-part="shadow" cx="80" cy="108" rx="40" ry="5" fill="var(--mk-empty-shadow)"/>
<path d="M50 30h40l18 18v42a8 8 0 0 1-8 8H50a8 8 0 0 1-8-8V38a8 8 0 0 1 8-8z" fill="var(--mk-empty-card)" ${INK}/>
<path d="M90 30v12a6 6 0 0 0 6 6h12" fill="none" ${INK}/>
<g data-mk-part="pulse"><circle cx="76" cy="70" r="16" fill="var(--mk-empty-alert-soft)" stroke="var(--mk-empty-alert)" stroke-width="2.5"/><path d="M76 62v9M76 78v.5" fill="none" stroke="var(--mk-empty-alert)" stroke-width="3.5" stroke-linecap="round"/></g>`,
  success: `<ellipse data-mk-part="shadow" cx="80" cy="108" rx="36" ry="5" fill="var(--mk-empty-shadow)"/>
<circle cx="80" cy="60" r="34" fill="var(--mk-empty-soft)" ${INK}/>
<path data-mk-part="draw" d="M64 61l11 11 22-24" fill="none" stroke="var(--mk-empty-accent)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
<g data-mk-part="twinkle" fill="var(--mk-empty-accent)"><path d="M126 26l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><circle cx="34" cy="34" r="3"/><circle cx="130" cy="84" r="2.5"/><path d="M30 80l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z"/></g>`,
};

/** The idle motion of each moving part; repeat forever, back and forth. */
function idle(svg: SVGSVGElement) {
  const timeline = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: 'sine.inOut' } });
  const part = (name: string) => svg.querySelector<SVGGElement>(`[data-mk-part="${name}"]`);
  const float = part('float');
  if (float) timeline.to(float, { y: -6, duration: 1.8 }, 0).to(part('shadow'), { scaleX: 0.86, transformOrigin: '50% 50%', duration: 1.8 }, 0);
  const orbit = part('orbit');
  if (orbit) timeline.to(orbit, { keyframes: { x: [0, -8, -4, 0], y: [0, -4, -10, 0] }, duration: 3.2, ease: 'sine.inOut' }, 0);
  const peek = part('peek');
  if (peek) timeline.to(peek, { y: -7, duration: 1.6 }, 0);
  const pulse = part('pulse');
  if (pulse) timeline.to(pulse, { scale: 1.07, transformOrigin: '50% 50%', duration: 1.1 }, 0);
  const twinkle = part('twinkle');
  if (twinkle) timeline.to(twinkle.children, { opacity: 0.25, scale: 0.7, transformOrigin: '50% 50%', duration: 0.9, stagger: 0.3 }, 0);
  return timeline;
}

export function createEmptyState(root: HTMLElement | null, options: EmptyStateOptions = {}): EmptyStateInstance {
  if (!root) return inert({ update() {} });
  registerMotion();
  const scope = createScope();
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  let loop: gsap.core.Timeline | null = null;
  scope.add(() => {
    loop?.kill();
    for (const effect of effects) effect.kill();
    effects.clear();
  });
  scope.attr(root, 'role', root.getAttribute('role') ?? 'status');
  scope.attr(root, 'data-mk-ready', '');

  const authored = root.childNodes.length > 0 && !options.title && !options.description;
  // The entrance writes inline styles: authored children get theirs back on destroy.
  for (const child of root.children) scope.attr(child, 'style', child.getAttribute('style'));
  const made: Element[] = [];
  scope.add(() => made.forEach((node) => node.remove()));

  const art = document.createElement('div');
  art.dataset.mkEmptyIllustration = '';
  art.setAttribute('aria-hidden', 'true');
  root.prepend(art);
  made.push(art);
  const drawArt = (name: EmptyIllustration | undefined) => {
    loop?.kill();
    loop = null;
    const kind = name ?? 'inbox';
    art.hidden = kind === 'none';
    if (kind === 'none') return art.replaceChildren();
    art.innerHTML = `<svg viewBox="0 0 160 120" width="160" height="120">${ART[kind]}</svg>`;
  };

  // Built content (or the authored one, kept as it is).
  const title = document.createElement('h3');
  title.dataset.mkEmptyTitle = '';
  const description = document.createElement('p');
  description.dataset.mkEmptyDescription = '';
  const actions = document.createElement('div');
  actions.dataset.mkEmptyActions = '';
  const fill = (next: Pick<EmptyStateOptions, 'title' | 'description' | 'actions'>) => {
    title.textContent = next.title ?? '';
    title.hidden = !next.title;
    description.textContent = next.description ?? '';
    description.hidden = !next.description;
    actions.replaceChildren(
      ...(next.actions ?? []).map((action, i) => {
        const element = document.createElement(action.href ? 'a' : 'button');
        if (element instanceof HTMLAnchorElement) element.href = action.href!;
        else element.type = 'button';
        const variant = action.variant ?? (i === 0 ? 'primary' : 'secondary');
        element.className = `mk-button ${variant === 'primary' ? 'mk-button--primary' : 'mk-button--tonal'}`;
        element.dataset.mkAction = action.id;
        element.textContent = action.label;
        return element;
      }),
    );
    actions.hidden = !next.actions?.length;
  };
  if (!authored) {
    root.append(title, description, actions);
    made.push(title, description, actions);
    fill(options);
  }
  drawArt(options.illustration);

  const parts = () => [...root.children].filter((child) => child !== art && !(child as HTMLElement).hidden) as HTMLElement[];

  const startLoop = () => {
    const svg = art.querySelector('svg');
    if (!svg || options.loop === false || reduced() || loop) return;
    loop = idle(svg);
  };

  /** The entrance: illustration first, then the text and the actions. */
  const enter = () => {
    const svg = art.querySelector('svg');
    if (reduced()) return;
    if (svg) {
      keep(gsap.fromTo(art, { opacity: 0, scale: 0.85, filter: 'blur(12px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.6, ease: EASE.pop, clearProps: 'opacity,transform,filter' }));
      const draw = svg.querySelector<SVGGeometryElement>('[data-mk-part="draw"]');
      if (draw) keep(gsap.fromTo(draw, { strokeDasharray: 60, strokeDashoffset: 60 }, { strokeDashoffset: 0, duration: 0.5, delay: 0.3, ease: EASE.wipe }));
    }
    keep(gsap.fromTo(parts(), { opacity: 0, y: 12, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.45, delay: svg ? 0.15 : 0, stagger: 0.06, ease: 'power2.out', clearProps: 'opacity,transform,filter' }));
  };

  let entered = false;
  let visible = true;
  if (typeof IntersectionObserver === 'function') {
    // Before it is seen, everything waits hidden; afterwards the loop only runs on screen.
    if (!reduced()) gsap.set([art, ...parts()], { opacity: 0 });
    scope.observe(
      new IntersectionObserver((entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible && !entered) {
          entered = true;
          enter();
          startLoop();
        }
        if (visible) loop?.play();
        else loop?.pause();
      }),
    ).observe(root);
  } else {
    entered = true;
    enter();
    startLoop();
  }

  scope.on(root, 'click', (event) => {
    const action = (event.target as Element | null)?.closest<HTMLElement>('[data-mk-action]');
    if (!action || !root.contains(action)) return;
    keep(press(action));
    options.onAction?.(action.dataset.mkAction!, event as MouseEvent);
    root.dispatchEvent(new CustomEvent('mk:action', { bubbles: true, detail: { id: action.dataset.mkAction } }));
  });

  return {
    update(next) {
      if (scope.disposed) return;
      const swap = () => {
        if (next.illustration !== undefined) {
          options = { ...options, illustration: next.illustration };
          drawArt(next.illustration);
        }
        if (!authored) fill({ title: next.title ?? options.title, description: next.description ?? options.description, actions: next.actions ?? options.actions });
        options = { ...options, ...next };
        if (entered) {
          enter();
          if (visible) startLoop();
        }
      };
      if (reduced() || !entered) return swap();
      keep(gsap.to([art, ...parts()], { opacity: 0, filter: 'blur(8px)', duration: 0.15, ease: 'power1.in', onComplete: swap }));
    },
    destroy: () => scope.dispose(),
  };
}
