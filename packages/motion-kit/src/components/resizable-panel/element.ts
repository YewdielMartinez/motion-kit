import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createResizablePanel, type ResizablePanelInstance } from './engine';

/** <mk-resizable-panel></mk-resizable-panel> */
export class MkResizablePanelElement extends MkElement<ResizablePanelInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createResizablePanel(this, options);
  }
}

export const defineResizablePanel = () => defineElement('mk-resizable-panel', MkResizablePanelElement);
