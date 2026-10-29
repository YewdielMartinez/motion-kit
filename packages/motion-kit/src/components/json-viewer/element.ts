import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createJsonViewer, type JsonViewerInstance } from './engine';

/** <mk-json-viewer></mk-json-viewer> */
export class MkJsonViewerElement extends MkElement<JsonViewerInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createJsonViewer(this, options);
  }
}

export const defineJsonViewer = () => defineElement('mk-json-viewer', MkJsonViewerElement);
