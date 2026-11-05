import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createMagnifyDock, type MagnifyDockInstance } from './engine';

/**
 * <mk-magnify-dock class="mk-magnify-dock" magnification="1.8">
 *   <button data-label="Archivos"><span class="mk-icon">folder</span></button>
 *   <hr />
 *   <a href="/papelera" data-label="Papelera"><span class="mk-icon">delete</span></a>
 * </mk-magnify-dock>
 * Emits mk:select ({value, label, index, launched, open}). Changing an attribute
 * recreates the engine and keeps the open items.
 */
export class MkMagnifyDockElement extends MkElement<MagnifyDockInstance> {
  static options: Record<string, OptionType> = {
    items: 'json',
    position: 'string',
    magnification: 'number',
    distance: 'number',
    baseSize: 'number',
    gap: 'number',
    panelPadding: 'number',
    spring: 'number',
    labelPosition: 'string',
    label: 'string',
    open: 'list',
    indicator: 'boolean',
    bounce: 'boolean',
    variant: 'string',
    openLabel: 'string',
  };

  protected create(options: Record<string, unknown>) {
    return createMagnifyDock(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.isConnected || !this.instance) return;
    const open = this.instance.open;
    this.instance.destroy();
    const options = this.options;
    this.instance = this.create(name === 'open' ? options : { ...options, open });
  }

  setOpen(value: string, open = true) {
    this.instance?.setOpen(value, open);
  }

  launch(value: string) {
    this.instance?.launch(value);
  }

  get open() {
    return this.instance?.open ?? [];
  }
}

export const defineMagnifyDock = () => defineElement('mk-magnify-dock', MkMagnifyDockElement);
