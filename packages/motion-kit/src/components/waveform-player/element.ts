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
  attributeChangedCallback(_name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    // Include absent attributes as undefined so removing src/disabled also updates in place.
    this.instance.update({ src: undefined, peaks: undefined, label: undefined, disabled: undefined, playbackRates: undefined, ...this.options });
  }
}
export const defineWaveformPlayer = () => defineElement('mk-waveform-player', MkWaveformPlayerElement);
