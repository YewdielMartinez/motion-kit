import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';

/* Size a one-line element so it spans its parent's content box (giant "Portfolio" / footer words). */

export interface FitTextOptions {
  /** Fraction of the available width to use; leaves room for side bearings. */
  safety?: number;
}

export interface FitTextInstance extends Instance {
  refit(): void;
}

export function createFitText(el: HTMLElement | null, options: FitTextOptions = {}): FitTextInstance {
  const parent = el?.parentElement;
  if (!el || !parent) {
    warnOnce('fit-text: element needs a parent');
    return inert({ refit() {} });
  }
  const safety = Math.min(1, Math.max(0.5, options.safety ?? 0.995));
  const scope = createScope();
  const previousSize = el.style.fontSize;

  const refit = () => {
    const style = getComputedStyle(parent);
    const available = parent.clientWidth - parseFloat(style.paddingLeft || '0') - parseFloat(style.paddingRight || '0');
    el.style.fontSize = '100px';
    const width = el.getBoundingClientRect().width;
    if (width > 0 && available > 0) el.style.fontSize = `${(100 * available * safety) / width}px`;
    else el.style.fontSize = previousSize;
  };

  // Refit on width changes only; the height change caused by fitting must not loop.
  let lastWidth = -1;
  scope
    .observe(
      new ResizeObserver(([entry]) => {
        const width = entry?.contentRect.width ?? 0;
        if (width === lastWidth) return;
        lastWidth = width;
        refit();
      }),
    )
    .observe(parent);
  refit();
  // A web font that arrives later changes the text's width, not the box's: refit then too.
  const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
  if (fonts) {
    void fonts.ready.then(() => {
      if (!scope.disposed) refit();
    });
    scope.on(fonts as unknown as EventTarget, 'loadingdone', refit);
  }
  el.dataset.mkReady = '';
  scope.add(() => {
    el.style.fontSize = previousSize;
    if (!el.getAttribute('style')) el.removeAttribute('style');
    delete el.dataset.mkReady;
  });

  return { refit, destroy: () => scope.dispose() };
}
