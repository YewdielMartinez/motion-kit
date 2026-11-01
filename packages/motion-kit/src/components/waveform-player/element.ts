import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createWaveformPlayer, type WaveformPlayerInstance, type WaveformPlayerOptions } from './engine';

export class MkWaveformPlayerElement extends MkElement<WaveformPlayerInstance> {
  static options: Record<string, OptionType> = { src: 'string', peaks: 'json', label: 'string', disabled: 'boolean', playbackRates: 'json' };
  protected create(options: Record<string, unknown>) { return createWaveformPlayer(this, options as WaveformPlayerOptions); }
  play() { return this.instance?.play() ?? Promise.resolve(false); }
  pause() { this.instance?.pause(); }
  seek(seconds: number) { this.instance?.seek(seconds); }
  update(options: Partial<WaveformPlayerOptions>) { this.instance?.update(options); }
  get state() { return this.instance?.state; }
  get audio() { return this.instance?.audio ?? null; }
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    const option = name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
    if (!Object.hasOwn(MkWaveformPlayerElement.options, option)) return;
    // Undefined resets only the removed option; imperative values for other options survive.
    this.instance.update({ [option]: this.options[option] });
  }
}
export const defineWaveformPlayer = () => defineElement('mk-waveform-player', MkWaveformPlayerElement);
