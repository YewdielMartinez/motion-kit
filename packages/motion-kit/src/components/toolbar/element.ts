import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createToolbar, type ToolbarInstance } from './engine';

/** <mk-toolbar></mk-toolbar> */
export class MkToolbarElement extends MkElement<ToolbarInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createToolbar(this, options);
  }
}

export const defineToolbar = () => defineElement('mk-toolbar', MkToolbarElement);
