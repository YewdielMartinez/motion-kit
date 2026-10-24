import { createScope, entrances, gsap, registerMotion } from '@yewdiel21/motion-kit';

/** Desplazamiento en px desde la posición armada (--stack) a la abierta (--spread). */
export function spreadOffset(layer: HTMLElement, stage: HTMLElement) {
  const stack = parseFloat(layer.style.getPropertyValue('--stack'));
  const spread = parseFloat(layer.style.getPropertyValue('--spread'));
  return ((spread - stack) / 100) * stage.clientHeight;
}

/**
 * Anclada (end +=200%, scrub 1). 0–.45: las capas se separan. .25–.6: etiquetas y contadores.
 * .85–1: se vuelve a armar. Con movimiento reducido, las capas se muestran abiertas y sin anclar.
 */
export function createBurgerExplode(section: HTMLElement) {
  registerMotion();
  const scope = createScope();
  const stage = section.querySelector<HTMLElement>('[data-explode-stage]')!;
  const layers = [...section.querySelectorAll<HTMLElement>('[data-layer]')];
  const inners = [...section.querySelectorAll<HTMLElement>('[data-label-inner]')];
  const nums = [...section.querySelectorAll<HTMLElement>('[data-num]')];
  if (!entrances()) {
    section.classList.add('is-static');
    scope.add(() => section.classList.remove('is-static'));
    return { destroy: () => scope.dispose() };
  }
  const ctx = gsap.context(() => {
    gsap.set(inners, { yPercent: 110, opacity: 0 });
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: section, start: 'top top', end: '+=200%', pin: true, scrub: 1, invalidateOnRefresh: true },
    });
    tl.to(layers, { y: (_i: number, el: HTMLElement) => spreadOffset(el, stage), ease: 'power2.inOut', duration: 0.45, stagger: 0.02 }, 0);
    tl.to(inners, { yPercent: 0, opacity: 1, ease: 'power3.out', duration: 0.2, stagger: 0.05 }, 0.25);
    nums.forEach((el, i) => {
      const to = Number(el.dataset.num);
      const o = { v: 0 };
      tl.fromTo(o, { v: 0 }, { v: to, duration: 0.2, ease: 'power1.out', onUpdate: () => void (el.textContent = String(Math.round(o.v))) }, 0.25 + i * 0.05);
    });
    tl.to(inners, { yPercent: 110, opacity: 0, duration: 0.08, stagger: 0.01 }, 0.85);
    tl.to(layers, { y: 0, ease: 'power2.inOut', duration: 0.15 }, 0.85);
  }, section);
  scope.add(() => ctx.revert());
  return { destroy: () => scope.dispose() };
}
