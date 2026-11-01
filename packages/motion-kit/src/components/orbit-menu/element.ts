import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createOrbitMenu, type OrbitMenuInstance } from './engine';

/** <mk-orbit-menu></mk-orbit-menu> */
export class MkOrbitMenuElement extends MkElement<OrbitMenuInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createOrbitMenu(this, options);
  }
}

export const defineOrbitMenu = () => defineElement('mk-orbit-menu', MkOrbitMenuElement);
