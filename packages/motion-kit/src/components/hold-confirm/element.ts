import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createHoldConfirm, type HoldConfirmInstance } from './engine';

/**
 * <mk-hold-confirm class="mk-hold-confirm" duration="1200"><button>Eliminar cuenta</button></mk-hold-confirm>
 * Hold the button (pointer, Space or Enter) to confirm. Emits mk:confirm.
 */
export class MkHoldConfirmElement extends MkElement<HoldConfirmInstance> {
  static options: Record<string, OptionType> = { duration: 'number', resetAfter: 'number', holdingLabel: 'string', doneLabel: 'string', hint: 'string', disabled: 'boolean' };

  protected create(options: Record<string, unknown>) {
    return createHoldConfirm(this, options);
  }

  reset() {
    this.instance?.reset();
  }

  get confirmed() {
    return this.instance?.confirmed ?? false;
  }
}

export const defineHoldConfirm = () => defineElement('mk-hold-confirm', MkHoldConfirmElement);
