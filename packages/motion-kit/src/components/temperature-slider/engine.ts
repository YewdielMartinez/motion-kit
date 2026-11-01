import { createNumericRange, type NumericOptions, type NumericInstance } from '../equalizer-slider/shared';

export interface TemperatureSliderOptions extends NumericOptions { unit?: 'C' | 'F' }
export interface TemperatureSliderInstance extends NumericInstance {}
export function createTemperatureSlider(root: HTMLElement | null, options: TemperatureSliderOptions = {}): TemperatureSliderInstance {
  const fahrenheit = options.unit === 'F';
  return createNumericRange(root, options, {
    prefix: 'temperature', label: 'Temperatura', min: fahrenheit ? 60 : 16, max: fahrenheit ? 86 : 30, value: fahrenheit ? 72 : 22,
    format: (n) => `${n}°${fahrenheit ? 'F' : 'C'}`,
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
}
