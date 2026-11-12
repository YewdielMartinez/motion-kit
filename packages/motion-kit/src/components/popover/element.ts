import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createPopover, type PopoverInstance } from './engine';

/**
 * <mk-popover class="mk-popover" [placement="top-end"] [modal="false"]>
 *   <button data-mk-popover-trigger>Filtros</button>
 *   <div data-mk-popover-content>…</div>
 * </mk-popover>
 * Emits mk:open-change ({open}).
 */
export class MkPopoverElement extends MkElement<PopoverInstance> {
  static options: Record<string, OptionType> = { label: 'string', placement: 'string', modal: 'boolean' };

  protected create(options: Record<string, unknown>) {
    return createPopover(this, options);
  }

  open() {
    this.instance?.open();
  }

  close() {
    this.instance?.close();
  }

  get isOpen() {
    return this.instance?.isOpen ?? false;
  }
}

export const definePopover = () => defineElement('mk-popover', MkPopoverElement);
