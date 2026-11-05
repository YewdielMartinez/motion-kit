import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createSlideConfirm, type SlideConfirmInstance } from './engine';

/**
 * <mk-slide-confirm class="mk-slide-confirm" label="Desliza para pagar" success-label="Pagado"></mk-slide-confirm>
 * Emits mk:confirm (detail.waitUntil(promise) keeps it loading), mk:success, mk:error ({reason}) and mk:reset.
 * `el.onConfirm = () => fetch(...)` does the same as a property (a returned promise is awaited).
 */
export class MkSlideConfirmElement extends MkElement<SlideConfirmInstance> {
  static options: Record<string, OptionType> = {
    label: 'string',
    loadingLabel: 'string',
    successLabel: 'string',
    errorLabel: 'string',
    threshold: 'number',
    resetAfter: 'number',
    errorDuration: 'number',
    burst: 'boolean',
    disabled: 'boolean',
    name: 'string',
    hint: 'string',
    height: 'string',
    trackColor: 'string',
    fillColor: 'string',
    thumbColor: 'string',
    iconColor: 'string',
    successColor: 'string',
    errorColor: 'string',
  };

  /** Runs on confirm; a returned promise is awaited (rejected = error). */
  onConfirm: (() => unknown) | undefined;

  protected create(options: Record<string, unknown>) {
    return createSlideConfirm(this, { ...options, onConfirm: () => this.onConfirm?.() });
  }

  reset() {
    this.instance?.reset();
  }

  confirm() {
    this.instance?.confirm();
  }

  get state() {
    return this.instance?.state ?? 'idle';
  }
}

export const defineSlideConfirm = () => defineElement('mk-slide-confirm', MkSlideConfirmElement);
