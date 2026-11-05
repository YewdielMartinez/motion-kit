import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createInputOtp, type InputOtpInstance, type InputOtpStatus } from './engine';

/**
 * <mk-input-otp class="mk-input-otp" length="6"> with the child markup shown in the README (light DOM).
 * `status` and `value` apply without recreating the engine (they animate); the other attributes
 * recreate it and keep the code. `label` names the input. After a reject the element writes
 * status="idle" back, so setting "error" again rejects again.
 */
export class MkInputOtpElement extends MkElement<InputOtpInstance> {
  static options: Record<string, OptionType> = {
    length: 'number',
    value: 'string',
    defaultValue: 'string',
    mask: 'boolean',
    caret: 'boolean',
    status: 'string',
    disabled: 'boolean',
    autoFocus: 'boolean',
    label: 'string',
    accentColor: 'string',
    inkColor: 'string',
    slotColor: 'string',
    digitColor: 'string',
    dangerColor: 'string',
    slotSize: 'number',
    gap: 'number',
    radius: 'number',
    bounce: 'number',
    settle: 'number',
    rise: 'number',
    cascade: 'number',
  };

  protected create(options: Record<string, unknown>) {
    return createInputOtp(this, {
      ...options,
      ariaLabel: options.label as string | undefined,
      onStatusChange: (status) => {
        // Reflect the engine's own return to idle so the attribute can say "error" again.
        if (this.hasAttribute('status') && this.getAttribute('status') !== status) this.setAttribute('status', status);
      },
    });
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.isConnected || !this.instance) return;
    if (name === 'status') return this.instance.setStatus((next ?? 'idle') as InputOtpStatus);
    if (name === 'value') return this.instance.setValue(next ?? '', false);
    const { value, status } = this.instance;
    this.instance.destroy();
    this.instance = this.create({ ...(!this.hasAttribute('value') ? { value } : {}), ...this.options, status: status === 'success' ? 'success' : 'idle' });
  }
}

export const defineInputOtp = () => defineElement('mk-input-otp', MkInputOtpElement);
