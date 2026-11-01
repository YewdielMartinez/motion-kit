import { createNumericRange, type NumericOptions, type NumericInstance } from '../equalizer-slider/shared';

export type TemperatureUnit = 'C' | 'F';
export interface TemperatureSliderOptions extends NumericOptions { unit?: TemperatureUnit }
export interface TemperatureSliderInstance extends NumericInstance {
  readonly unit: TemperatureUnit;
  /** Converts the value into `unit` and glides to it. `min`/`max` default to the unit's comfort range. */
  setUnit(unit: TemperatureUnit, range?: { min?: number; max?: number; step?: number }, notify?: boolean): void;
}
const RANGE = { C: { min: 16, max: 30, value: 22 }, F: { min: 60, max: 86, value: 72 } } as const;
const convert = (value: number, from: TemperatureUnit, to: TemperatureUnit) => from === to ? value : to === 'F' ? value * 9 / 5 + 32 : (value - 32) * 5 / 9;

export function createTemperatureSlider(root: HTMLElement | null, options: TemperatureSliderOptions = {}): TemperatureSliderInstance {
  let unit: TemperatureUnit = options.unit === 'F' ? 'F' : 'C';
  const formatFor = (next: TemperatureUnit) => (n: number) => `${n}°${next}`;
  const range = createNumericRange(root, options, {
    prefix: 'temperature', label: 'Temperatura', ...RANGE[unit],
    format: formatFor(unit),
    decorate({ track, thumb }) {
      const rail = document.createElement('span'); rail.dataset.mkTemperatureRail = ''; rail.setAttribute('aria-hidden', 'true'); track.prepend(rail);
      const fill = document.createElement('span'); fill.dataset.mkTemperatureFill = ''; rail.append(fill);
      const ticks = document.createElement('span'); ticks.dataset.mkTemperatureTicks = ''; ticks.setAttribute('aria-hidden', 'true');
      for (let i = 0; i <= 14; i++) ticks.append(document.createElement('i'));
      track.prepend(ticks); thumb.textContent = '··';
      return (ratio) => {
        root?.style.setProperty('--mk-temperature-warm', `${Math.round(ratio * 100)}%`);
        fill.style.width = `${ratio * 100}%`;
      };
    },
  });
  return {
    get value() { return range.value; },
    get unit() { return unit; },
    setValue: range.setValue,
    reset: range.reset,
    setUnit(next, limits = {}, notify = false) {
      const target: TemperatureUnit = next === 'F' ? 'F' : 'C';
      const value = Math.round(convert(range.value, unit, target));
      unit = target;
      range.configure({ min: limits.min ?? RANGE[target].min, max: limits.max ?? RANGE[target].max, step: limits.step, format: options.formatValue ?? formatFor(target), value }, notify);
    },
    destroy: range.destroy,
  };
}
