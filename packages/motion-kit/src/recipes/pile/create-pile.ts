import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';
import { shows, thresholds } from '../../core/visible';
import type { PileLayer } from './pile-math';

export { pileLayers, type PileLayer } from './pile-math';

/*
 * spencergabor.com project grid: a pile of two or three rotated layers that
 * scale in (CSS, elastic) once the pile scrolls into view. The rotations are
 * generated once with `pileLayers()` and written into the markup with
 * `pileStyle()`, so server and client render the same pile.
 */

export interface PileOptions {
  /** Fraction of the pile that must be visible before it scales in. */
  threshold?: number;
}

export type PileInstance = Instance;

/** Inline style for a back layer: `style={pileStyle(layer)}`. */
export const pileStyle = (layer: PileLayer) =>
  `--mk-rot:${layer.rotation.toFixed(2)};--mk-px:${layer.offsetX.toFixed(2)};--mk-py:${layer.offsetY}`;

export function createPile(root: HTMLElement | null, options: PileOptions = {}): PileInstance {
  if (!root) {
    warnOnce('pile: missing root');
    return inert();
  }
  const scope = createScope();
  const threshold = Math.min(1, Math.max(0, options.threshold ?? 0.25));
  const io = scope.observe(
    new IntersectionObserver(
      ([entry]) => {
        if (!entry || !shows(entry, threshold)) return;
        root.dataset.mkInview = '';
        io.disconnect();
      },
      { threshold: thresholds(threshold) },
    ),
  );
  io.observe(root);
  root.dataset.mkReady = '';
  scope.add(() => {
    delete root.dataset.mkInview;
    delete root.dataset.mkReady;
  });
  return { destroy: () => scope.dispose() };
}
