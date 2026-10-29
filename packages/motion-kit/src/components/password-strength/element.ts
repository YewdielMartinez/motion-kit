import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createPasswordStrength, type PasswordStrengthInstance } from './engine';

/**
 * <mk-password-strength class="mk-password-strength" min-length="10">
 *   <input type="password" name="password" autocomplete="new-password" aria-label="Contraseña" />
 * </mk-password-strength>
 * Emits mk:strength ({score, label, met}).
 */
export class MkPasswordStrengthElement extends MkElement<PasswordStrengthInstance> {
  static options: Record<string, OptionType> = { minLength: 'number', requireScore: 'number', labels: 'json' };

  protected create(options: Record<string, unknown>) {
    return createPasswordStrength(this, options);
  }

  get score() {
    return this.instance?.score ?? 0;
  }
}

export const definePasswordStrength = () => defineElement('mk-password-strength', MkPasswordStrengthElement);
