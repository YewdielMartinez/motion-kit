import { MkElement, defineElement, type OptionType } from '../../elements/base';
import type { Instance } from '../../core/types';
import type { AnchorPlacement } from '../../motion/anchor';
import type { DialogVariant } from '../dialog/engine';
import { createMenu, type MenuDensity, type MenuInstance } from './engine';

/**
 * <mk-menu id="opciones" [variant="liquid"] [keep-open] [placement="bottom-end"] [density="compact"] [label]>
 *   <button data-mk-item data-mk-value="ajustes">Ajustes</button> …
 * </mk-menu>
 * Any [data-mk-open="opciones"] opens it from that button; choosing an option
 * emits `mk:select` (detail.value, detail.item).
 */
export class MkMenuElement extends MkElement<Instance> {
  static options: Record<string, OptionType> = { variant: 'string', keepOpen: 'boolean', label: 'string', ticket: 'boolean', placement: 'string', density: 'string' };

  menu: MenuInstance | null = null;

  /** `density` and `label` change in place (an open menu stays open); the other attributes rebuild it. */
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.menu) return;
    const dialog = this.menu.element;
    if (name === 'density') {
      if (next === 'compact') dialog.setAttribute('data-mk-density', 'compact');
      else dialog.removeAttribute('data-mk-density');
    } else if (name === 'label') {
      if (next) dialog.setAttribute('aria-label', next);
      else dialog.removeAttribute('aria-label');
    } else super.attributeChangedCallback(name, previous, next);
  }

  protected create(options: Record<string, unknown>): Instance {
    const original = [...this.childNodes];
    const dialog = document.createElement('dialog');
    dialog.className = 'mk-dialog mk-menu';
    if (options.label) dialog.setAttribute('aria-label', options.label as string);
    dialog.append(...original);
    this.append(dialog);
    const menu = createMenu(dialog, {
      ticket: Boolean(options.ticket),
      density: options.density === 'compact' ? ('compact' as MenuDensity) : undefined,
      placement: (options.placement as AnchorPlacement) || undefined,
      variant: (options.variant as DialogVariant) ?? 'morph',
      closeOnSelect: !options.keepOpen,
      triggers: this.id || false,
    });
    this.menu = menu;
    return {
      destroy: () => {
        menu.destroy();
        this.append(...original);
        dialog.remove();
        this.menu = null;
      },
    };
  }

  open(origin?: HTMLElement | null) {
    this.menu?.open(origin);
  }

  close() {
    this.menu?.close();
  }

  get isOpen() {
    return this.menu?.isOpen ?? false;
  }
}

export const defineMenu = () => defineElement('mk-menu', MkMenuElement);
