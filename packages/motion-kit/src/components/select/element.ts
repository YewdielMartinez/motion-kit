import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createSelect, type SelectInstance } from './engine';

/**
 * <mk-select class="mk-select" label="Equipo"><select name="equipo">…</select></mk-select>
 * The select inside gives the options and stays in step (forms post it). Emits mk:change ({value}).
 */
export class MkSelectElement extends MkElement<SelectInstance> {
  static options: Record<string, OptionType> = { value: 'string', name: 'string', label: 'string', placeholder: 'string', disabled: 'boolean' };

  protected create(options: Record<string, unknown>) {
    return createSelect(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'value' && next !== null) this.instance.setValue(next, false);
    else super.attributeChangedCallback(name, previous, next);
  }

  get value() {
    return this.instance?.value ?? '';
  }
}

export const defineSelect = () => defineElement('mk-select', MkSelectElement);
