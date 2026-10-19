import { inert, warnOnce, type Instance } from '../../core/types';
import { installDetailsMotion } from '../../motion/details';

/*
 * Stepbro's PrettyDetails for every <details> under `root` (or `root` itself):
 * height and content fade in 0.32 s on the signature curve, chevron 180° in 0.25 s.
 */

export type DetailsInstance = Instance;

export function createDetails(root: HTMLElement | null): DetailsInstance {
  if (!root) {
    warnOnce('details: missing root');
    return inert();
  }
  const uninstall = installDetailsMotion(root);
  root.dataset.mkReady = '';
  let destroyed = false;
  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      uninstall();
      delete root.dataset.mkReady;
    },
  };
}
