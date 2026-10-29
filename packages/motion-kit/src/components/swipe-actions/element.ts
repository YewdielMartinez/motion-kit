import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createSwipeActions, type SwipeActionsInstance } from './engine';

/**
 * <mk-swipe-actions class="mk-swipe-actions">
 *   <div data-mk-swipe-row>
 *     <div data-mk-swipe-actions="left"><button data-mk-swipe-action="archive" aria-label="Archivar">…</button></div>
 *     <div data-mk-swipe-content>…the row…</div>
 *     <div data-mk-swipe-actions="right"><button data-mk-swipe-action="delete" data-mk-swipe-remove aria-label="Eliminar">…</button></div>
 *   </div>
 * </mk-swipe-actions>
 * Emits mk:action ({action, row}) and mk:open ({row, side}).
 */
export class MkSwipeActionsElement extends MkElement<SwipeActionsInstance> {
  static options: Record<string, OptionType> = { fullSwipe: 'number' };

  protected create(options: Record<string, unknown>) {
    return createSwipeActions(this, options);
  }

  close() {
    this.instance?.close();
  }
}

export const defineSwipeActions = () => defineElement('mk-swipe-actions', MkSwipeActionsElement);
