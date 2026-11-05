import { gsap, registerMotion } from '../../core/gsap';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * GlassSwitch: what it does and where its parameters come from (kit file, timings).
 * Contract: works on existing markup, takes defaults from core/timing.ts,
 * respects reduced motion, and destroy() leaves the DOM as it found it.
 */

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface GlassSwitchOptions {}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface GlassSwitchInstance extends Instance {}

export function createGlassSwitch(root: HTMLElement | null, options: GlassSwitchOptions = {}): GlassSwitchInstance {
  if (!root) {
    warnOnce('glass-switch: missing root');
    return inert();
  }
  registerMotion();
  const scope = createScope();
  const ctx = gsap.context(() => {});
  void options;
  root.dataset.mkReady = '';

  return {
    destroy() {
      scope.dispose();
      ctx.revert();
      delete root.dataset.mkReady;
    },
  };
}
