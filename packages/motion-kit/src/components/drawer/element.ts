import { defineElement, type OptionType } from '../../elements/base';
import type { DialogInstance, DialogOptions } from '../dialog/engine';
import { MkDialogElement } from '../dialog/element';
import { createDrawer, type DrawerSide } from './engine';

/**
 * <mk-drawer id="filtros" side="left" heading="Filtros" [description] [size="sm|lg"] [no-backdrop] [persistent]>…</mk-drawer>
 * Any [data-mk-open="filtros"] opens it. Children move into a native <dialog class="mk-dialog mk-drawer">
 * (header, body and a [data-mk-part="footer"] child kept out of the scroll) and back on disconnect.
 */
export class MkDrawerElement extends MkDialogElement {
  static options: Record<string, OptionType> = { ...MkDialogElement.options, side: 'string' };

  /** The drawer's width classes (`size="sm|lg"`; xl is the large one). */
  protected classesFor(size: string | null | undefined): string[] {
    return size === 'sm' ? ['mk-drawer--sm'] : size === 'lg' || size === 'xl' ? ['mk-drawer--lg'] : [];
  }

  protected createEngine(dialog: HTMLDialogElement, options: DialogOptions, attributes: Record<string, unknown>): DialogInstance {
    dialog.classList.add('mk-drawer');
    const { variant: _variant, placement: _placement, float: _float, ...rest } = options;
    return createDrawer(dialog, { ...rest, side: attributes.side as DrawerSide | undefined });
  }
}

export const defineDrawer = () => defineElement('mk-drawer', MkDrawerElement);
