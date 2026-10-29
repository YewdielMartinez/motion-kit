import { gsap, ELASTIC, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { blurIn, blurOut, rollDigits } from '../../motion/micro';

/*
 * Notification bell: a bell with a badge on a button. notify() rings it — the
 * bell swings from its top in a damped arc (±18°) with the clapper a beat
 * behind, waves ripple out, the badge pops in elastically (or its number rolls
 * up), and an optional message rises beside it for a few seconds. The button's
 * name carries the count and a polite status announces new ones.
 */

export interface NotificationBellOptions {
  count?: number;
  /** Accessible name before the count (default 'Notificaciones'). */
  label?: string;
  /** How long a message stays, in ms (default 3200). */
  messageDuration?: number;
  /** Above this the badge reads n+ (default 99). */
  max?: number;
  onOpen?: () => void;
}

export interface NotificationBellInstance extends Instance {
  /** Ring with a new notification (and show `message`, as text). */
  notify(message?: string): void;
  setCount(count: number): void;
  clear(): void;
  readonly count: number;
}

const SVG = 'http://www.w3.org/2000/svg';
const BODY = 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2H4.5z';

export function createNotificationBell(root: HTMLElement | null, options: NotificationBellOptions = {}): NotificationBellInstance {
  const button = root ? ((root.matches('button') ? root : root.querySelector('button')) as HTMLButtonElement | null) : null;
  if (!root || !button) return inert({ notify() {}, setCount() {}, clear() {}, count: 0 });
  registerMotion();
  const scope = createScope();
  const max = Number.isFinite(options.max) && options.max! > 0 ? Math.floor(options.max!) : 99;
  const label = options.label ?? 'Notificaciones';
  const stay = Number.isFinite(options.messageDuration) ? Math.max(0, options.messageDuration!) : 3200;
  let count = Math.max(0, Math.round(Number.isFinite(options.count) ? options.count! : 0));

  const made: Element[] = [];
  scope.add(() => made.forEach((element) => element.remove()));
  const icon = document.createElementNS(SVG, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  icon.dataset.mkBellIcon = '';
  const bell = document.createElementNS(SVG, 'g');
  bell.dataset.mkPart = 'bell';
  const body = document.createElementNS(SVG, 'path');
  body.setAttribute('d', BODY);
  const top = document.createElementNS(SVG, 'path');
  top.setAttribute('d', 'M12 3v2');
  bell.append(body, top);
  const clapper = document.createElementNS(SVG, 'path');
  clapper.setAttribute('d', 'M10 20.5a2 2 0 0 0 4 0');
  clapper.dataset.mkPart = 'clapper';
  icon.append(bell, clapper);
  const waves = document.createElement('span');
  waves.dataset.mkBellWaves = '';
  waves.setAttribute('aria-hidden', 'true');
  const badge = document.createElement('span');
  badge.dataset.mkBellBadge = '';
  badge.setAttribute('aria-hidden', 'true');
  button.prepend(waves, icon);
  button.append(badge);
  const bubble = document.createElement('span');
  bubble.dataset.mkBellMessage = '';
  bubble.setAttribute('aria-hidden', 'true');
  bubble.hidden = true;
  const live = document.createElement('span');
  live.className = 'mk-sr-only';
  live.setAttribute('role', 'status');
  (root === button ? button : root).append(bubble, live);
  made.push(waves, icon, badge, bubble, live);

  scope.attr(button, 'type', button.getAttribute('type') ?? 'button');
  scope.attr(button, 'data-mk-bell', '');
  scope.attr(root, 'data-mk-ready', '');

  let hideTimer: ReturnType<typeof setTimeout> | undefined;
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  scope.add(() => {
    clearTimeout(hideTimer);
    for (const effect of effects) effect.kill();
    effects.clear();
    gsap.killTweensOf([bell, clapper, badge, bubble]);
  });

  const text = (n: number) => (n > max ? `${max}+` : String(n));
  const name = () => (count ? `${label}, ${count} sin leer` : label);
  const paint = () => {
    scope.attr(button, 'aria-label', name());
    badge.hidden = count === 0;
  };

  const showBadge = (previous: number) => {
    if (count === 0) {
      if (reduced() || previous === 0) {
        badge.hidden = true;
        return;
      }
      keep(gsap.to(badge, { scale: 0, duration: 0.2, ease: 'power2.in', onComplete: () => void (badge.hidden = true), clearProps: 'scale,transform' }));
      return;
    }
    if (previous === 0) {
      badge.textContent = text(count);
      badge.hidden = false;
      if (!reduced()) keep(gsap.fromTo(badge, { scale: 0 }, { scale: 1, duration: 0.8, ease: ELASTIC, clearProps: 'scale,transform' }));
    } else keep(rollDigits(badge, text(count), count >= previous ? 1 : -1, 0.4));
  };

  const ring = () => {
    if (reduced()) return;
    gsap.killTweensOf([bell, clapper]);
    keep(gsap.fromTo(bell, { rotation: 0 }, { keyframes: { rotation: [18, -14, 10, -6, 3, 0] }, duration: 1, ease: 'power1.out', svgOrigin: '12 4', clearProps: 'rotation,transform' }));
    keep(gsap.fromTo(clapper, { x: 0 }, { keyframes: { x: [0, -2.5, 2, -1.4, 0.8, 0] }, duration: 1, delay: 0.06, ease: 'power1.out', clearProps: 'x,transform' }));
    for (let i = 0; i < 2; i++) {
      const wave = document.createElement('i');
      waves.append(wave);
      keep(gsap.fromTo(wave, { scale: 0.6, opacity: 0.55 }, { scale: 1.9, opacity: 0, duration: 0.8, delay: i * 0.18, ease: 'power2.out', onComplete: () => wave.remove() }));
    }
  };

  // The message rises on the side with room inside the bell's container (and the window), so a bell at the
  // right edge of a card speaks to its left instead of running over the next thing.
  const place = () => {
    bubble.style.maxWidth = '';
    const box = root.getBoundingClientRect();
    const frame = root.parentElement?.getBoundingClientRect();
    const right = Math.min(frame?.right ?? innerWidth, innerWidth) - box.right;
    const left = box.left - Math.max(frame?.left ?? 0, 0);
    const side = right >= bubble.offsetWidth + 12 || right >= left ? 'right' : 'left';
    bubble.dataset.mkSide = side;
    bubble.style.maxWidth = `min(16rem, ${Math.max(140, (side === 'right' ? right : left) - 12)}px)`;
  };

  const say = (message: string) => {
    clearTimeout(hideTimer);
    gsap.killTweensOf(bubble);
    bubble.textContent = message;
    bubble.hidden = false;
    place();
    keep(blurIn(bubble, { from: 'pop' }));
    hideTimer = setTimeout(() => {
      if (scope.disposed) return;
      const out = blurOut(bubble, {
        to: 'up',
        onComplete: () => {
          bubble.hidden = true;
          gsap.set(bubble, { clearProps: 'all' });
        },
      });
      keep(out);
    }, stay);
  };

  const setCount = (next: number, announce = false) => {
    if (scope.disposed || !Number.isFinite(next)) return;
    const previous = count;
    count = Math.max(0, Math.round(next));
    if (count === previous) return;
    paint();
    showBadge(previous);
    if (announce) live.textContent = name();
    root.dispatchEvent(new CustomEvent('mk:count', { bubbles: true, detail: { count } }));
  };

  scope.on(button, 'click', () => {
    options.onOpen?.();
    root.dispatchEvent(new CustomEvent('mk:open', { bubbles: true, detail: { count } }));
  });
  badge.textContent = text(count);
  paint();

  return {
    notify(message) {
      if (scope.disposed) return;
      setCount(count + 1, true);
      ring();
      if (message) say(String(message));
      if (message) live.textContent = `${name()}. ${message}`;
    },
    setCount: (next) => setCount(next),
    clear: () => setCount(0),
    get count() {
      return count;
    },
    destroy: () => scope.dispose(),
  };
}
