import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createCreditCard, type CreditCardField, type CreditCardInstance } from './engine';

/**
 * <mk-credit-card class="mk-credit-card"></mk-credit-card>
 * Makes the card and the four fields (or uses input[data-mk-card-field="number|name|expiry|cvc"] inside).
 * Emits mk:change ({brand, complete, valid}) and mk:complete; the card data stays in the form.
 */
export class MkCreditCardElement extends MkElement<CreditCardInstance> {
  static options: Record<string, OptionType> = { tilt: 'boolean', labels: 'json', names: 'json' };

  protected create(options: Record<string, unknown>) {
    return createCreditCard(this, options);
  }

  focusField(field: CreditCardField) {
    this.instance?.focus(field);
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
