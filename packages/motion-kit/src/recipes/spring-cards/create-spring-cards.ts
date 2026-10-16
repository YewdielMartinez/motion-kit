import { gsap, ELASTIC, registerMotion } from '../../core/gsap';
import { entrances, reduced } from '../../core/reduced';
import { createSpring, type Spring } from '../../core/spring';
import { whileVisible } from '../../core/loop';
import { bindPointer, pointer, takeMovement } from '../../core/pointer';
import { clamp } from '../../core/math';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * spencergabor.com hero: each card owns a spring that starts at a random offset
 * and is pulled home shortly after; pointer movement near a card adds velocity
 * with a (1 − distance)^falloff · push weight. CSS turns the variables into
 * translate/rotate (see spring-cards.css).
 */

export interface SpringCardsOptions {
  /** Cards inside the root. */
  selector?: string;
  /** Random start offset range, ±px. */
  initialOffset?: number;
  /** Delay before the springs are pulled to rest, ms. */
  releaseAfter?: number;
  /** Strength of the pointer push. */
  push?: number;
  /** Exponent of the distance falloff. */
  falloff?: number;
  /** Per-frame decay of the pushed velocity. */
  damping?: number;
  stiffness?: number;
  friction?: number;
  /** Scale-in entrance. */
  entrance?: boolean;
  stagger?: number;
  delay?: number;
}

export type SpringCardsInstance = Instance;

const VARS = ['--mk-x', '--mk-y', '--mk-velocity'] as const;

interface Card {
  el: HTMLElement;
  spring: Spring;
  push: { x: number; y: number };
  cx: number;
  cy: number;
}

const rand = (min: number, max: number) => Math.random() * (max - min) + min;

export function createSpringCards(root: HTMLElement | null, options: SpringCardsOptions = {}): SpringCardsInstance {
  const o = {
    selector: '[data-mk-card]',
    initialOffset: 100,
    releaseAfter: 100,
    push: 0.4,
    falloff: 6,
    damping: 0.9,
    stiffness: 0.05,
    friction: 0.8,
    entrance: true,
    stagger: 0.08,
    delay: 0.4,
    ...options,
  };
  const elements = root ? [...root.querySelectorAll<HTMLElement>(o.selector)] : [];
  if (!root || !elements.length) {
    warnOnce(`spring-cards: no "${o.selector}" inside the root`);
    return inert();
  }

  registerMotion();
  const scope = createScope();
  const ctx = gsap.context(() => {});
  scope.add(() => ctx.revert());

  if (o.entrance && entrances()) {
    ctx.add(() => gsap.fromTo(elements, { scale: 0 }, { scale: 1, duration: 1, ease: ELASTIC, stagger: o.stagger, delay: o.delay }));
  }
  root.dataset.mkReady = '';
  scope.add(() => {
    delete root.dataset.mkReady;
    elements.forEach((el) => VARS.forEach((name) => el.style.removeProperty(name)));
  });

  if (reduced()) return { destroy: () => scope.dispose() };

  scope.add(bindPointer());
  const cards: Card[] = elements.map((el) => {
    const spring = createSpring(o.stiffness, o.friction);
    spring.current.x = spring.target.x = rand(-o.initialOffset, o.initialOffset);
    spring.current.y = spring.target.y = rand(-o.initialOffset, o.initialOffset);
    return { el, spring, push: { x: 0, y: 0 }, cx: 0, cy: 0 };
  });
  scope.timeout(() => cards.forEach(({ spring }) => (spring.target.x = spring.target.y = 0)), o.releaseAfter);

  // Centres in page coordinates; the card element is only scaled, never translated.
  const measure = () =>
    cards.forEach((card) => {
      const rect = card.el.getBoundingClientRect();
      card.cx = rect.left + scrollX + rect.width / 2;
      card.cy = rect.top + scrollY + rect.height / 2;
    });
  measure();
  scope.observe(new ResizeObserver(measure)).observe(root);

  scope.add(
    whileVisible(root, (dt) => {
      const movement = takeMovement();
      const mx = clamp(movement.mx, -80, 80);
      const my = clamp(movement.my, -80, 80);
      const decay = Math.pow(o.damping, dt);

      for (const card of cards) {
        const { spring, push } = card;
        push.x *= decay;
        push.y *= decay;
        spring.current.x += push.x * dt;
        spring.current.y += push.y * dt;
        spring.update(dt);

        if (pointer.active) {
          const dx = ((pointer.x + scrollX - card.cx) / innerWidth) * 2;
          const dy = ((pointer.y + scrollY - card.cy) / innerHeight) * 2;
          const k = Math.pow(Math.max(0, 1 - Math.hypot(dx, dy)), o.falloff) * o.push;
          push.x += mx * k;
          push.y += my * k;
        }

        const style = card.el.style;
        style.setProperty('--mk-x', spring.current.x.toFixed(2));
        style.setProperty('--mk-y', spring.current.y.toFixed(2));
        style.setProperty('--mk-velocity', (spring.velocity.x - spring.velocity.y).toFixed(3));
      }
    }),
  );

  return { destroy: () => scope.dispose() };
}
