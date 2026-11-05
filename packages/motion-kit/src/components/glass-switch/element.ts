import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createGlassSwitch, type GlassSwitchInstance } from './engine';

/**
 * <mk-glass-switch class="mk-glass-switch" name="wifi" checked>Wi-Fi</mk-glass-switch>
 * <mk-glass-switch class="mk-glass-switch" icons="theme" label="Modo oscuro"></mk-glass-switch>
 * The text inside names the switch (or `label`). Changing `checked` moves the
 * thumb without a new engine. Emits mk:change ({checked}); the checkbox inside
 * fires the usual input/change.
 */
export class MkGlassSwitchElement extends MkElement<GlassSwitchInstance> {
  static options: Record<string, OptionType> = {
    checked: 'boolean',
    name: 'string',
    value: 'string',
    label: 'string',
    disabled: 'boolean',
    required: 'boolean',
    size: 'string',
    icons: 'string',
    solid: 'boolean',
    duration: 'number',
  };

  protected create(options: Record<string, unknown>) {
    return createGlassSwitch(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'checked') this.instance.setChecked(next !== null && next !== 'false');
    else {
      // Another option: a new engine that keeps the current state.
      const live = this.instance.checked;
      this.instance.destroy();
      this.instance = createGlassSwitch(this, { ...this.options, checked: live });
    }
  }

  get checked() {
    return this.instance?.checked ?? this.hasAttribute('checked');
  }

  set checked(value: boolean) {
    this.instance?.setChecked(Boolean(value));
  }
}

export const defineGlassSwitch = () => defineElement('mk-glass-switch', MkGlassSwitchElement);
