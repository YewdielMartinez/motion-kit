import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createTagInput, type TagInputInstance, type TagInputSize, type TagInputVariant } from './engine';

/**
 * <mk-tag-input class="mk-tag-input" label="Etiquetas" value="diseño,urgente" suggestions="diseño,código,urgente" max="5" name="tags">
 * </mk-tag-input>
 * size="sm|md|lg", variant="filled|outlined" and labels (JSON, other languages) change in place. Emits mk:change ({value}).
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
    size: 'string',
    variant: 'string',
    labels: 'json',
  };

  protected create(options: Record<string, unknown>) {
    return createTagInput(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    const list = (next ?? '').split(',').map((item) => item.trim()).filter(Boolean);
    if (name === 'value') this.instance.setValue(list);
    else if (name === 'suggestions') this.instance.setSuggestions(list);
    else if (name === 'size') this.instance.setSize((next ?? 'md') as TagInputSize);
    else if (name === 'variant') this.instance.setVariant((next ?? 'filled') as TagInputVariant);
    else if (name === 'labels') this.instance.setLabels((this.options.labels as Record<string, string> | undefined) ?? {});
    else super.attributeChangedCallback(name, previous, next);
  }

  get value() {
    return this.instance?.value ?? [];
  }
}

export const defineTagInput = () => defineElement('mk-tag-input', MkTagInputElement);
