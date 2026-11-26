import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createThemePicker, type ThemePickerInstance } from './engine';

/**
 * <mk-theme-picker show-hidden themes="neogreen,pink"></mk-theme-picker>
 * Emits `mk:theme` on document when a theme is chosen (from setTheme).
 */
export class MkThemePickerElement extends MkElement<ThemePickerInstance> {
  static options: Record<string, OptionType> = { showHidden: 'boolean', themes: 'list', animateIn: 'boolean' };

  protected create(options: Record<string, unknown>) {
    return createThemePicker(this, options);
  }

  select(id: string) {
    this.instance?.select(id);
  }
}

export const defineThemePicker = () => defineElement('mk-theme-picker', MkThemePickerElement);
