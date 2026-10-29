import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createEditableTable, type EditableTableInstance } from './engine';

/** <mk-editable-table></mk-editable-table> */
export class MkEditableTableElement extends MkElement<EditableTableInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createEditableTable(this, options);
  }
}

export const defineEditableTable = () => defineElement('mk-editable-table', MkEditableTableElement);
