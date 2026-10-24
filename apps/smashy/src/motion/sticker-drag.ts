import { createScope, gsap, reduced } from '@yewdiel21/motion-kit';
import { Draggable } from 'gsap/Draggable';

/** Sticker arrastrable que vuelve a su sitio con elastic.out(1,.5) 1 s. Giro base en data-rotate. */
export function createStickerDrag(el: HTMLElement) {
  gsap.registerPlugin(Draggable);
  const scope = createScope();
  const rotation = Number(el.dataset.rotate ?? 0);
  gsap.set(el, { rotation });
  scope.add(() => gsap.set(el, { clearProps: 'transform' }));
  if (reduced()) return { destroy: () => scope.dispose() };
  const [drag] = Draggable.create(el, {
    type: 'x,y',
    zIndexBoost: true,
    onPress: () => void gsap.to(el, { scale: 1.08, rotation: rotation + 6, duration: 0.2, overwrite: 'auto' }),
    onRelease: () => void gsap.to(el, { x: 0, y: 0, scale: 1, rotation, duration: 1, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' }),
  });
  scope.add(() => drag?.kill());
  return { destroy: () => scope.dispose() };
}
