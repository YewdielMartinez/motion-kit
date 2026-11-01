import { gsap, EASE } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createNumericRange, type NumericOptions, type NumericInstance } from './shared';

export interface EqualizerSliderOptions extends NumericOptions {
  /** Static waveform heights 0…1. This control does not analyze or play audio. */
  waveform?: number[];
  /** Number of decorative bars, 12…72; default 40. */
  bars?: number;
}
export interface EqualizerSliderInstance extends NumericInstance {}
export function createEqualizerSlider(root: HTMLElement | null, options: EqualizerSliderOptions = {}): EqualizerSliderInstance {
  return createNumericRange(root, options, {
    prefix: 'equalizer', label: 'Volumen', min: 0, max: 100, value: 60, format: (n) => `${n} %`,
    decorate({ track, keep }) {
      const wave = document.createElement('span'); wave.dataset.mkEqualizerWave = ''; wave.setAttribute('aria-hidden', 'true'); track.prepend(wave);
      const count = Math.max(12, Math.min(72, Math.round(Number.isFinite(options.bars) ? options.bars! : 40)));
      const bars = Array.from({ length: count }, (_, i) => {
        const bar = document.createElement('span');
        const supplied = options.waveform?.[i % options.waveform.length];
        const height = Number.isFinite(supplied) ? Math.max(0.1, Math.min(1, supplied!)) : 0.25 + 0.75 * Math.abs(Math.sin(i * 1.73) * Math.cos(i * 0.41));
        bar.style.height = `${height * 100}%`; wave.append(bar); return bar;
      });
      return (ratio, _value, animate) => bars.forEach((bar, i) => {
        const on = i / Math.max(1, count - 1) <= ratio;
        const changed = bar.hasAttribute('data-mk-on') !== on;
        bar.toggleAttribute('data-mk-on', on);
        if (animate && changed && !reduced()) keep(gsap.fromTo(bar, { scaleY: 0.72 }, { scaleY: 1, duration: 0.35, ease: EASE.swatch, overwrite: 'auto', clearProps: 'transform' }));
      });
    },
  });
}
