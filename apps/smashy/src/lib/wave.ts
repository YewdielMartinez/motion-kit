import { createWaveTransition, type WaveTransition } from '../motion/page-transition';

let instance: WaveTransition | null = null;

/** La capa de olas es persistente: una sola instancia para la transición y la intro. */
export const wave = () => (instance ??= createWaveTransition(document.querySelector<HTMLElement>('[data-wave]')!));
