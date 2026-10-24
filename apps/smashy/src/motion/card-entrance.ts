import { ScrollTrigger, entrances, gsap, registerMotion } from '@yewdiel21/motion-kit';

export const cardDelay = (i: number) => (i % 3) * 0.1 + 0.05 * Math.floor(i / 3);

/** CRAV: top 85%, once; opacidad 0→1, y 64→0, .72 s power3.out. */
export function createCardEntrance(group: HTMLElement) {
  registerMotion();
  if (!entrances()) return { destroy() {} };
  const ctx = gsap.context(() => {
    group.querySelectorAll<HTMLElement>('[data-card]').forEach((card, i) => {
      gsap.set(card, { opacity: 0, y: 64 });
      ScrollTrigger.create({
        trigger: card,
        start: 'top 85%',
        once: true,
        onEnter: () => void gsap.to(card, { opacity: 1, y: 0, duration: 0.72, delay: cardDelay(i), ease: 'power3.out', overwrite: 'auto' }),
      });
    });
  }, group);
  return { destroy: () => ctx.revert() };
}

/** Al cambiar de pestaña, el grupo nuevo entra escalonado. */
export function showGroup(group: HTMLElement) {
  if (entrances()) gsap.fromTo(group.querySelectorAll('[data-card]'), { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.06, ease: 'power3.out', overwrite: true });
  ScrollTrigger.refresh();
}
