import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createProgress, type ProgressInstance } from './engine';

/**
 * <mk-progress class="mk-progress" value="40" label="Subida" show-value></mk-progress>
 * Without `value` (or value="indeterminate") it is indeterminate. A new value moves the fill.
 */
export class MkProgressElement extends MkElement<ProgressInstance> {
  static options: Record<string, OptionType> = { value: 'number', min: 'number', max: 'number', label: 'string', variant: 'string', showValue: 'boolean' };

  protected create(options: Record<string, unknown>) {
    return createProgress(this, { ...options, value: typeof options.value === 'number' ? options.value : null });
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'value') this.instance.setValue(next === null || !Number.isFinite(Number(next)) ? null : Number(next));
    else super.attributeChangedCallback(name, previous, next);
  }

  setValue(value: number | null) {
    this.instance?.setValue(value);
  }

  get value() {
    return this.instance?.value ?? null;
  }
}

export const defineProgress = () => defineElement('mk-progress', MkProgressElement);
