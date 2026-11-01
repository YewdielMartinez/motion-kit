import { gsap, EASE } from '../../core/gsap';
import { createChoices } from '../radio-group/shared';
import { inert, type Instance } from '../../core/types';

export interface RatingScaleOptions {
  /** Inclusive numeric scale; defaults to 0…10, or 1…5 for sentiment. */
  min?: number; max?: number; value?: number | null; defaultValue?: number | null;
  variant?: 'numbered' | 'sentiment';
  labels?: string[]; label?: string; name?: string;
  disabled?: boolean; required?: boolean; error?: string;
  onChange?: (value: number | null) => void;
}
export interface RatingScaleInstance extends Instance {
  readonly value: number | null;
  setValue(value: number | null, notify?: boolean): void;
  reset(notify?: boolean): void;
}
const SENTIMENTS = ['Muy mal', 'Mal', 'Regular', 'Bien', 'Muy bien'];
const SYMBOLS = ['⌢', '⌢', '−', '⌣', '⌣'];
export function createRatingScale(root: HTMLElement | null, options: RatingScaleOptions = {}): RatingScaleInstance {
  if (!root) return inert({ value: null, setValue() {}, reset() {} });
  const sentiment = options.variant === 'sentiment';
  const min = Number.isFinite(options.min) ? Math.round(options.min!) : sentiment ? 1 : 0;
  const max = Number.isFinite(options.max) ? Math.max(min, Math.min(min + 20, Math.round(options.max!))) : sentiment ? min + 4 : min + 10;
  const labels = options.labels ?? (sentiment ? SENTIMENTS : []);
  const items = Array.from({ length: max - min + 1 }, (_, i) => ({
    value: String(min + i), label: labels[i] ?? String(min + i), symbol: sentiment ? SYMBOLS[Math.min(4, Math.round(i / Math.max(1, max - min) * 4))] : String(min + i),
  }));
  const normalize = (value: number | null | undefined) => value != null && Number.isFinite(value) ? String(Math.max(min, Math.min(max, Math.round(value)))) : null;
  const instance = createChoices(root, 'rating-scale', {
    ...options, variant: sentiment ? 'sentiment' : 'numbered', items, value: normalize(options.value !== undefined ? options.value : options.defaultValue), defaultValue: normalize(options.defaultValue !== undefined ? options.defaultValue : options.value),
    caption: (value) => value === null ? 'Sin responder' : labels[Number(value) - min] ?? `${value} de ${max}`,
    eventValue: (value) => value === null ? null : Number(value),
    onChange: (value) => options.onChange?.(value === null ? null : Number(value)),
    decorate(labels, index, previous, animate, keep) {
      // Numbers fill up to the answer, like the equalizer's lit bars.
      labels.forEach((label, i) => label.toggleAttribute('data-mk-in-range', !sentiment && index >= 0 && i < index));
      if (!animate || index < 0) return;
      if (sentiment) {
        // The chosen face reacts to its mood: positive jumps, neutral wavers, negative nods down.
        const mood = index / Math.max(1, labels.length - 1) * 2 - 1;
        const mark = labels[index]!.querySelector('[data-mk-rating-scale-mark]');
        keep(gsap.timeline()
          .to(mark, { y: mood > 0 ? -8 * mood : 4 * -mood, rotate: mood === 0 ? 8 : 12 * mood, duration: .14, ease: 'power2.out' })
          .to(mark, { y: 0, rotate: 0, duration: .55, ease: EASE.click, clearProps: 'y,rotate' }));
        return;
      }
      // A short wave travels from the previous answer to the new one.
      const from = previous >= 0 ? previous : 0, step = index >= from ? 1 : -1;
      for (let i = from, k = 0; i !== index; i += step, k++) {
        keep(gsap.timeline({ delay: Math.min(k * .03, .3) })
          .to(labels[i]!, { y: -5, duration: .12, ease: 'power2.out' })
          .to(labels[i]!, { y: 0, duration: .4, ease: EASE.click, clearProps: 'y' }));
      }
    },
  });
  return {
    get value() { return instance.value === null ? null : Number(instance.value); },
    setValue: (value, notify = false) => instance.setValue(normalize(value), notify),
    reset: (notify = false) => instance.reset(notify),
    destroy: () => instance.destroy(),
  };
}
