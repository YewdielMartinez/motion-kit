import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createFileExplorer, type FileExplorerInstance } from './engine';

/** <mk-file-explorer></mk-file-explorer> */
export class MkFileExplorerElement extends MkElement<FileExplorerInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createFileExplorer(this, options);
  }
}

export const defineFileExplorer = () => defineElement('mk-file-explorer', MkFileExplorerElement);
