import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createMultiSelect, type MultiSelectInstance, type MultiSelectSize, type MultiSelectVariant } from './engine';

/**
 * <mk-multi-select class="mk-multi-select" label="Etiquetas">
 *   <select multiple name="etiquetas"><option>Diseño</option><option selected>Código</option></select>
 * </mk-multi-select>
 * Or options='[{"value":"ana","label":"Ana"}]' value="ana" name="personas". Emits mk:change ({value}).
 * size="sm|md|lg", variant="filled|outlined" and labels change in place. Other languages: labels='{"clearAll":"Clear all","remove":"Remove {label}","cleared":"Selection cleared"}'.
 */
export class MkMultiSelectElement extends MkElement<MultiSelectInstance> {
  static options: Record<string, OptionType> = { options: 'json', value: 'list', placeholder: 'string', label: 'string', name: 'string', max: 'number', closeOnSelect: 'boolean', disabled: 'boolean', size: 'string', variant: 'string', labels: 'json' };

  protected create(options: Record<string, unknown>) {
    return createMultiSelect(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'value') this.instance.setValue((next ?? '').split(',').map((item) => item.trim()).filter(Boolean));
    else if (name === 'size') this.instance.setSize((next ?? 'md') as MultiSelectSize);
    else if (name === 'variant') this.instance.setVariant((next ?? 'filled') as MultiSelectVariant);
    else if (name === 'labels') this.instance.setLabels((this.options.labels as Record<string, string> | undefined) ?? {});
    else super.attributeChangedCallback(name, previous, next);
  }

  get value() {
    return this.instance?.value ?? [];
  }
}

export const defineMultiSelect = () => defineElement('mk-multi-select', MkMultiSelectElement);
