import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createTagInput, type TagInputInstance } from './engine';

/**
 * <mk-tag-input class="mk-tag-input" label="Etiquetas" value="diseño,urgente" suggestions="diseño,código,urgente" max="5" name="tags">
 * </mk-tag-input>
 * Emits mk:change ({value}).
 */
export class MkTagInputElement extends MkElement<TagInputInstance> {
  static options: Record<string, OptionType> = {
    value: 'list',
    suggestions: 'list',
    placeholder: 'string',
    label: 'string',
    name: 'string',
    max: 'number',
    restrict: 'boolean',
    allowDuplicates: 'boolean',
    disabled: 'boolean',
  };

  protected create(options: Record<string, unknown>) {
    return createTagInput(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    const list = (next ?? '').split(',').map((item) => item.trim()).filter(Boolean);
    if (name === 'value') this.instance.setValue(list);
    else if (name === 'suggestions') this.instance.setSuggestions(list);
    else super.attributeChangedCallback(name, previous, next);
  }

  get value() {
    return this.instance?.value ?? [];
  }
}

export const defineTagInput = () => defineElement('mk-tag-input', MkTagInputElement);
