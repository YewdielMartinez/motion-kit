import { ScrollTrigger, createScope, gsap, reduced, registerMotion } from '@yewdiel21/motion-kit';

/**
 * Sticker que se pega con el scroll (CRAV: --peel-amount 1→0 entre -120 % y 30 %, scrub 1)
 * y se despega un 30 % al pasar el puntero.
 */
export function createPeel(el: HTMLElement) {
  registerMotion();
  const scope = createScope();
  if (reduced()) {
    el.style.setProperty('--peel', '0');
    return { destroy: () => scope.dispose() };
  }
  const state = { p: 1 };
  const apply = () => el.style.setProperty('--peel', state.p.toFixed(3));
  apply();
  const st = ScrollTrigger.create({
    trigger: el,
    start: 'top 95%',
    end: 'top 40%',
    scrub: 1,
    onUpdate: (self) => {
      state.p = 1 - self.progress;
      apply();
    },
  });
  scope.on(el, 'pointerenter', () => void gsap.to(state, { p: 0.3, duration: 0.4, ease: 'power2.out', onUpdate: apply }));
  scope.on(el, 'pointerleave', () => void gsap.to(state, { p: 0, duration: 0.6, ease: 'elastic.out(1, 0.5)', onUpdate: apply }));
  scope.add(() => {
    st.kill();
    gsap.killTweensOf(state);
  });
  return { destroy: () => scope.dispose() };
}
