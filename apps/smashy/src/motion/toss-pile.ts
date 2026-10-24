import { createScope, gsap, reduced } from '@yewdiel21/motion-kit';
import { Draggable } from 'gsap/Draggable';

export const shouldToss = (dx: number, dy: number, vx: number, vy: number, distance = 120, speed = 800) =>
  Math.hypot(dx, dy) > distance || Math.hypot(vx, vy) > speed;

const ROT = [-3, 4, -6, 2, -2];

/** Pila de tickets: el de arriba se arrastra; si se lanza, vuela y pasa al fondo. */
export function createTossPile(pile: HTMLElement, next: HTMLElement | null) {
  gsap.registerPlugin(Draggable);
  const scope = createScope();
  const order = () => [...pile.querySelectorAll<HTMLElement>('[data-ticket]')];
  const layout = (animate: boolean) =>
    order().forEach((el, i) =>
      gsap.to(el, { x: 0, y: i * 10, rotation: ROT[i % ROT.length], scale: 1 - i * 0.03, zIndex: 100 - i, duration: animate && !reduced() ? 0.5 : 0, ease: 'back.out(1.6)' }),
    );
  let drag: Draggable | undefined;
  const sendBack = (el: HTMLElement, dir: number) => {
    const done = () => {
      pile.append(el);
      layout(true);
      bind();
    };
    if (reduced()) return done();
    gsap.to(el, { x: dir * innerWidth * 0.6, y: '-=60', rotation: dir * 25, duration: 0.35, ease: 'power2.in', onComplete: done });
  };
  const bind = () => {
    drag?.kill();
    drag = undefined;
    const top = order()[0];
    if (!top || reduced()) return;
    let lx = 0;
    let ly = 0;
    let lt = 0;
    let vx = 0;
    let vy = 0;
    [drag] = Draggable.create(top, {
      type: 'x,y',
      onPress() {
        const d = this as Draggable;
        lx = d.x;
        ly = d.y;
        lt = performance.now();
        vx = vy = 0;
      },
      onDrag() {
        const d = this as Draggable;
        const t = performance.now();
        const dt = Math.max(1, t - lt);
        vx = ((d.x - lx) / dt) * 1000;
        vy = ((d.y - ly) / dt) * 1000;
        lx = d.x;
        ly = d.y;
        lt = t;
      },
      onRelease() {
        const d = this as Draggable;
        if (shouldToss(d.x, d.y, vx, vy)) sendBack(top, Math.sign(d.x || vx) || 1);
        else gsap.to(top, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.5)' });
      },
    });
  };
  layout(false);
  bind();
  if (next)
    scope.on(next, 'click', () => {
      const top = order()[0];
      if (top) sendBack(top, 1);
    });
  scope.add(() => {
    drag?.kill();
    gsap.killTweensOf(order());
  });
  return { destroy: () => scope.dispose() };
}
