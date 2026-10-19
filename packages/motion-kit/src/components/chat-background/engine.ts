import { gsap, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { TIMING } from '../../core/timing';
import { inert, warnOnce, type Instance } from '../../core/types';

/*
 * Stepbro's PrettyBackground: two soft blobs (primary-container and
 * tertiary-container, 800 px radial gradients, saturate 150 %) orbit behind the
 * chat and a grain sits on top. Energy (0…1, e.g. the microphone's) speeds the
 * orbits up (10 − 3.5·e s and 15 − 4.5·e s), brightens the blobs (.5 + .15·e) and
 * scales them ((1 + .1·e)·scale). Onboarding's "busy" state pushes it to energy
 * 1.6 and scale 1.8 in 0.8 s (power2.out) and back in 0.6 s (power2.inOut).
 */

export interface ChatBackgroundOptions {
  energy?: number;
  scale?: number;
}

export interface ChatBackgroundInstance extends Instance {
  setEnergy(energy: number): void;
  setScale(scale: number): void;
  /** Onboarding's busy state: energy 1.6 / scale 1.8, or back to rest. */
  busy(on: boolean): void;
  readonly energy: number;
  readonly scale: number;
}

const VARS = ['--mk-chat-orbit-1', '--mk-chat-orbit-2', '--mk-chat-blob-opacity', '--mk-chat-scale'];
const instances = new WeakMap<Element, ChatBackgroundInstance>();

/** The background instance running on `el` (steps and chat use it to drive the energy). */
export const chatBackgroundOf = (el: Element | null | undefined) => (el ? (instances.get(el) ?? null) : null);

export function createChatBackground(root: HTMLElement | null, options: ChatBackgroundOptions = {}): ChatBackgroundInstance {
  if (!root) {
    warnOnce('chat-background: missing root');
    return inert({ setEnergy() {}, setScale() {}, busy() {}, energy: 0, scale: 1 });
  }
  registerMotion();
  const scope = createScope();
  const state = { energy: options.energy ?? 0, scale: options.scale ?? 1 };
  let noise = root.querySelector<HTMLElement>(':scope > .mk-chat-background__noise');
  if (!noise) {
    noise = document.createElement('div');
    noise.className = 'mk-chat-background__noise';
    noise.setAttribute('aria-hidden', 'true');
    root.append(noise);
    const created = noise;
    scope.add(() => created.remove());
  }
  scope.attr(root, 'aria-hidden', 'true');

  const paint = () => {
    const e = Math.max(0, state.energy);
    root.style.setProperty('--mk-chat-orbit-1', `${Math.max(1, 10 - 3.5 * e).toFixed(3)}s`);
    root.style.setProperty('--mk-chat-orbit-2', `${Math.max(1, 15 - 4.5 * e).toFixed(3)}s`);
    root.style.setProperty('--mk-chat-blob-opacity', (0.5 + 0.15 * e).toFixed(3));
    root.style.setProperty('--mk-chat-scale', ((1 + 0.1 * e) * state.scale).toFixed(3));
  };
  scope.add(() => {
    gsap.killTweensOf(state);
    for (const name of VARS) root.style.removeProperty(name);
    if (root.getAttribute('style') === '') root.removeAttribute('style');
  });
  paint();

  const instance: ChatBackgroundInstance = {
    setEnergy(energy: number) {
      state.energy = Number.isFinite(energy) ? energy : 0;
      paint();
    },
    setScale(scale: number) {
      state.scale = Number.isFinite(scale) ? scale : 1;
      paint();
    },
    busy(on: boolean) {
      const to = on ? { energy: 1.6, scale: 1.8 } : { energy: 0, scale: 1 };
      gsap.killTweensOf(state);
      if (reduced()) {
        Object.assign(state, to);
        paint();
        return;
      }
      gsap.to(state, {
        ...to,
        duration: on ? TIMING.onboarding.busy : TIMING.onboarding.idle,
        ease: on ? 'power2.out' : 'power2.inOut',
        onUpdate: paint,
      });
    },
    get energy() {
      return state.energy;
    },
    get scale() {
      return state.scale;
    },
    destroy() {
      instances.delete(root);
      scope.dispose();
      delete root.dataset.mkReady;
    },
  };
  instances.set(root, instance);
  root.dataset.mkReady = '';
  return instance;
}
