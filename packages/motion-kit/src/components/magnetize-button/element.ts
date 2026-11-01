import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createMagnetizeButton, type MagnetizeButtonInstance } from './engine';

export class MkMagnetizeButtonElement extends MkElement<MagnetizeButtonInstance> {
  static options: Record<string, OptionType> = { label: 'string', count: 'number', reach: 'number' };
  protected create(options: Record<string, unknown>) { return createMagnetizeButton(this, options); }
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    const focused = this.contains(document.activeElement);
    super.attributeChangedCallback(name, previous, next);
    if (focused) this.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  }
}
export const defineMagnetizeButton = () => defineElement('mk-magnetize-button', MkMagnetizeButtonElement);
