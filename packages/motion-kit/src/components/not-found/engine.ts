import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { blurIn, press } from '../../motion/micro';

export interface NotFoundOptions {
  brand?: string;
  title?: string;
  description?: string;
  homeHref?: string;
  homeLabel?: string;
  backLabel?: string;
  showBack?: boolean;
  /** A router may own Back. Without this callback it calls history.back(). */
  onBack?: () => void;
}
export interface NotFoundInstance extends Instance { replay(): void; }
const ILLUSTRATION = '<svg viewBox="0 0 320 140" fill="none" aria-hidden="true"><path data-mk-lost-track d="M20 115H100Q118 115 118 95V72Q118 53 138 53H185Q205 53 205 73V95Q205 115 224 115H300"/><g data-mk-lost-four><path d="M72 23L35 79H84M77 23V107"/><path d="M263 23L226 79H275M268 23V107"/></g><g data-mk-lost-portal><rect x="124" y="18" width="72" height="96" rx="32"/><ellipse cx="160" cy="66" rx="17" ry="29"/><path d="M145 66h30M160 51v30"/></g><path data-mk-lost-star d="M211 13v12m-6-6h12M105 118v8m-4-4h8"/></svg>';
export function createNotFound(root: HTMLElement | null, options: NotFoundOptions = {}): NotFoundInstance {
  if (!root) return inert({ replay() {} });
  registerMotion();
  const scope = createScope();
  const authored = [...root.childNodes];
  const content = document.createElement('div'); content.dataset.mkNotFoundContent = '';
  const art = document.createElement('div'); art.dataset.mkNotFoundArt = ''; art.innerHTML = ILLUSTRATION;
  const eyebrow = document.createElement('p'); eyebrow.dataset.mkNotFoundCode = ''; eyebrow.textContent = `404 · ${options.brand ?? 'Motion Kit'}`;
  const heading = document.createElement('h2'); heading.textContent = options.title ?? 'Este camino se perdió.';
  const description = document.createElement('p'); description.dataset.mkNotFoundDescription = ''; description.textContent = options.description ?? 'La página que buscas no está aquí. Volvamos a un lugar conocido.';
  const actions = document.createElement('div'); actions.dataset.mkNotFoundActions = '';
  const home = document.createElement('a'); home.href = options.homeHref ?? '/'; home.textContent = options.homeLabel ?? 'Volver al inicio';
  actions.append(home);
  const back = document.createElement('button'); back.type = 'button'; back.textContent = options.backLabel ?? 'Ir atrás';
  back.disabled = !options.onBack && history.length <= 1;
  if (options.showBack !== false) actions.append(back);
  content.append(art, eyebrow, heading, description, actions);
  root.replaceChildren(content);
  scope.add(() => { content.remove(); root.append(...authored); });
  scope.attr(root, 'data-mk-not-found', '');
  scope.attr(root, 'data-mk-ready', '');
  let entering: gsap.core.Animation | null = null;
  let drawing: gsap.core.Animation | null = null;
  let pressing: gsap.core.Animation | null = null;
  const portal = art.querySelector('[data-mk-lost-portal]');
  const replay = () => {
    if (scope.disposed) return;
    entering?.kill(); drawing?.kill();
    if (reduced()) { gsap.set([art, eyebrow, heading, description, actions], { clearProps: 'all' }); return; }
    entering = blurIn([art, eyebrow, heading, description, actions], { from: 'soft', duration: .5, stagger: .055 });
    drawing = gsap.fromTo(portal, { rotation: -12, scale: .82, transformOrigin: '50% 50%' }, { rotation: 0, scale: 1, duration: .8, ease: EASE.swatch });
  };
  scope.on(back, 'click', () => { if (!back.disabled) { pressing?.kill(); pressing = press(back); if (options.onBack) options.onBack(); else history.back(); } });
  scope.on(home, 'click', () => { pressing?.kill(); pressing = press(home); });
  replay();
  scope.add(() => { entering?.kill(); drawing?.kill(); pressing?.kill(); });
  return { replay, destroy: () => scope.dispose() };
}
