import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createQuantity, type QuantityInstance } from './engine';
/** Light DOM: supply the same child markup shown in the README. */
export class MkQuantityElement extends MkElement<QuantityInstance> {
  static options: Record<string, OptionType> = { min: 'number', max: 'number', step: 'number', value: 'number', disabled: 'boolean' };
  protected create(options: Record<string, unknown>) { return createQuantity(this, options); }
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.isConnected || !this.instance) return;
    const value = this.instance.value;
    this.instance.destroy();
    this.instance = this.create({ ...(!this.hasAttribute('value') ? { value } : {}), ...this.options });
  }
}
export const defineQuantity = () => defineElement('mk-quantity', MkQuantityElement);
