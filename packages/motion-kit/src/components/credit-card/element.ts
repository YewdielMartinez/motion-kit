import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createCreditCard, type CreditCardField, type CreditCardInstance, type CreditCardValues } from './engine';

/**
 * <mk-credit-card class="mk-credit-card"></mk-credit-card>
 * Makes the card and the four fields (or uses input[data-mk-card-field="number|name|expiry|cvc"] inside).
 * Emits mk:change ({brand, complete, valid}) and mk:complete; the card data stays in the form.
 * Attributes: tilt, morph (both default true; "false" turns them off), wave-duration, labels, names (JSON).
 * Changing one recreates the engine and keeps what was typed.
 */
export class MkCreditCardElement extends MkElement<CreditCardInstance> {
  static options: Record<string, OptionType> = { tilt: 'boolean', morph: 'boolean', waveDuration: 'number', labels: 'json', names: 'json' };

  protected create(options: Record<string, unknown>) {
    return createCreditCard(this, options);
  }

  attributeChangedCallback(_name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.isConnected || !this.instance) return;
    const typed = this.instance.values;
    this.instance.destroy();
    this.instance = this.create(this.options);
    this.instance.setValues(typed, false);
  }

  focusField(field: CreditCardField) {
    this.instance?.focus(field);
  }

  setValues(values: Partial<CreditCardValues>, animate?: boolean) {
    this.instance?.setValues(values, animate);
  }

  flip(back?: boolean) {
    this.instance?.flip(back);
  }

  get values() {
    return this.instance?.values;
  }

  get brand() {
    return this.instance?.brand ?? 'unknown';
  }
}

export const defineCreditCard = () => defineElement('mk-credit-card', MkCreditCardElement);
