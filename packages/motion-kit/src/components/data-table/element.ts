import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createDataTable, type DataTableInstance } from './engine';

/** <mk-data-table></mk-data-table> */
export class MkDataTableElement extends MkElement<DataTableInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createDataTable(this, options);
  }
}

export const defineDataTable = () => defineElement('mk-data-table', MkDataTableElement);
