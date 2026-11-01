import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createOrbitMenu, type OrbitMenuInstance } from './engine';

/**
 * <mk-orbit-menu class="mk-orbit-menu">
 *   <button data-mk-orbit-toggle aria-label="Acciones"></button>
 *   <button data-mk-orbit-item data-mk-value="nuevo" aria-label="Nuevo">…svg…</button> …
 * </mk-orbit-menu>
 * Options swirl out around the middle button. Emits mk:toggle ({open}) and mk:select ({value}).
 */
export class MkOrbitMenuElement extends MkElement<OrbitMenuInstance> {
  static options: Record<string, OptionType> = { radius: 'number', start: 'number', closeOnSelect: 'boolean' };

  protected create(options: Record<string, unknown>) {
    return createOrbitMenu(this, options);
  }

  open() {
    this.instance?.open();
  }

  close() {
    this.instance?.close();
  }
}

export const defineOrbitMenu = () => defineElement('mk-orbit-menu', MkOrbitMenuElement);
