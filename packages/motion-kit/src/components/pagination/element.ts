import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createPagination, type PaginationInstance } from './engine';
/** Light DOM: supply the same child markup shown in the README. */
export class MkPaginationElement extends MkElement<PaginationInstance> {
  static options: Record<string, OptionType> = { totalPages: 'number', page: 'number', siblings: 'number' };
  protected create(options: Record<string, unknown>) { return createPagination(this, options); }
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.isConnected || !this.instance) return;
    const page = this.instance.page;
    this.instance.destroy();
    this.instance = this.create({ ...(!this.hasAttribute('page') ? { page } : {}), ...this.options });
  }
}
export const definePagination = () => defineElement('mk-pagination', MkPaginationElement);
