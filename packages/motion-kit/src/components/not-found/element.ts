import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createNotFound, type NotFoundInstance } from './engine';

export class MkNotFoundElement extends MkElement<NotFoundInstance> {
  static options: Record<string, OptionType> = { brand: 'string', title: 'string', description: 'string', homeHref: 'string', homeLabel: 'string', backLabel: 'string', showBack: 'boolean' };
  protected create(options: Record<string, unknown>) { return createNotFound(this, options); }
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    const active = document.activeElement;
    const focused = this.contains(active);
    const back = active?.tagName === 'BUTTON';
    super.attributeChangedCallback(name, previous, next);
    if (focused) (this.querySelector<HTMLElement>(back ? 'button:not(:disabled)' : 'a') ?? this.querySelector<HTMLElement>('a'))?.focus({ preventScroll: true });
  }
}
export const defineNotFound = () => defineElement('mk-not-found', MkNotFoundElement);
