import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createSelect, type SelectInstance, type SelectSize, type SelectVariant } from './engine';

/**
 * <mk-select class="mk-select" label="Equipo" size="sm" variant="outlined"><select name="equipo">…</select></mk-select>
 * The select inside gives the options and stays in step (forms post it). Emits mk:change ({value}).
 * Other languages: labels='{"menu":"Options","placeholder":"Choose…","trigger":"{label}: {value}"}'.
 * `value`, `size`, `variant` and `labels` change in place; the rest rebuilds the button.
 */
export class MkSelectElement extends MkElement<SelectInstance> {
  static options: Record<string, OptionType> = { value: 'string', name: 'string', label: 'string', placeholder: 'string', disabled: 'boolean', size: 'string', variant: 'string', labels: 'json' };

  protected create(options: Record<string, unknown>) {
    return createSelect(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'value' && next !== null) this.instance.setValue(next, false);
    else if (name === 'size') this.instance.setSize((next ?? 'md') as SelectSize);
    else if (name === 'variant') this.instance.setVariant((next ?? 'filled') as SelectVariant);
    else if (name === 'labels') this.instance.setLabels((this.options.labels as Record<string, string> | undefined) ?? {});
    else super.attributeChangedCallback(name, previous, next);
  }

  get value() {
    return this.instance?.value ?? '';
  }
}

export const defineSelect = () => defineElement('mk-select', MkSelectElement);
