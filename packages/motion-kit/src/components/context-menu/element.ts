import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createContextMenu, type ContextMenuInstance } from './engine';

/**
 * <mk-context-menu class="mk-context-menu">
 *   <article>…the area…</article>
 *   <dialog class="mk-dialog mk-menu" data-mk-context-menu aria-label="Acciones">
 *     <button data-mk-item data-mk-value="rename">Renombrar</button>
 *     <hr data-mk-separator />
 *     <button data-mk-item data-mk-value="delete" disabled>Eliminar</button>
 *   </dialog>
 * </mk-context-menu>
 * Emits mk:select (detail.value, detail.item) from the dialog.
 */
export class MkContextMenuElement extends MkElement<ContextMenuInstance> {
  static options: Record<string, OptionType> = { keepOpen: 'boolean', overrideEditable: 'boolean', longPress: 'number', variant: 'string' };

  protected create(options: Record<string, unknown>) {
    const { keepOpen, ...rest } = options;
    return createContextMenu(this, { ...rest, closeOnSelect: !keepOpen });
  }

  openAt(x: number, y: number) {
    this.instance?.openAt(x, y);
  }

  open(origin?: HTMLElement | null) {
    this.instance?.open(origin);
  }

  close() {
    this.instance?.close();
  }

  get isOpen() {
    return this.instance?.isOpen ?? false;
  }
}

export const defineContextMenu = () => defineElement('mk-context-menu', MkContextMenuElement);
