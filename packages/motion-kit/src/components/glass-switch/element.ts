import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createGlassSwitch, type GlassSwitchInstance } from './engine';

/** <mk-glass-switch></mk-glass-switch> */
export class MkGlassSwitchElement extends MkElement<GlassSwitchInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createGlassSwitch(this, options);
  }
}

export const defineGlassSwitch = () => defineElement('mk-glass-switch', MkGlassSwitchElement);
