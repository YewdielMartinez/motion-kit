import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createParticleButton, type ParticleButtonInstance } from './engine';

export class MkParticleButtonElement extends MkElement<ParticleButtonInstance> {
  static options: Record<string, OptionType> = { label: 'string', count: 'number', distance: 'number' };
  protected create(options: Record<string, unknown>) { return createParticleButton(this, options); }
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    const focused = this.contains(document.activeElement);
    super.attributeChangedCallback(name, previous, next);
    if (focused) this.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  }
}
export const defineParticleButton = () => defineElement('mk-particle-button', MkParticleButtonElement);
