import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createInputOtp, type InputOtpInstance } from './engine';
/** Light DOM: supply the same child markup shown in the README. */
export class MkInputOtpElement extends MkElement<InputOtpInstance> {
  static options: Record<string, OptionType> = { length: 'number', value: 'string', mask: 'boolean' };
  protected create(options: Record<string, unknown>) { return createInputOtp(this, options); }
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.isConnected || !this.instance) return;
    const value = this.instance.value;
    this.instance.destroy();
    this.instance = this.create({ ...(!this.hasAttribute('value') ? { value } : {}), ...this.options });
  }
}
export const defineInputOtp = () => defineElement('mk-input-otp', MkInputOtpElement);
