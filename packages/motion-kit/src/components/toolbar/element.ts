import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createToolbar, type ToolbarInstance } from './engine';

/**
 * <mk-toolbar class="mk-toolbar" aria-label="Herramientas" value="lapiz">
 *   <button data-mk-tool="lapiz" aria-label="Lápiz">…svg…</button> …
 * </mk-toolbar>
 * The chosen tool's blob stretches like slime to the next one. Emits mk:change ({value}).
 */
export class MkToolbarElement extends MkElement<ToolbarInstance> {
  static options: Record<string, OptionType> = { value: 'string', orientation: 'string', tips: 'boolean' };

  protected create(options: Record<string, unknown>) {
    return createToolbar(this, options);
  }

  get value() {
    return this.instance?.value ?? '';
  }

  set value(next: string) { this.instance?.setValue(next); }
  setValue(value: string, notify = false) { this.instance?.setValue(value, notify); }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (name === 'value' && this.instance) { if (next !== null) this.instance.setValue(next); return; }
    super.attributeChangedCallback(name, previous, next);
  }
}

export const defineToolbar = () => defineElement('mk-toolbar', MkToolbarElement);
