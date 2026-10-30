import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createFileExplorer, type FileEntry, type FileExplorerInstance } from './engine';

/**
 * <mk-file-explorer class="mk-file-explorer" root-label="Mi unidad" view="grid"
 *   files='[{"id":"docs","name":"Documentos","children":[{"id":"cv","name":"Currículum.pdf","size":184320}]}]'>
 * </mk-file-explorer>. Emits mk:open ({id, entry}), mk:navigate ({id, folder}), mk:select ({ids}), mk:change ({files, change}).
 */
export class MkFileExplorerElement extends MkElement<FileExplorerInstance> {
  static options: Record<string, OptionType> = {
    files: 'json',
    rootLabel: 'string',
    folder: 'string',
    view: 'string',
    tree: 'boolean',
    readOnly: 'boolean',
    locale: 'string',
    label: 'string',
  };

  protected create(options: Record<string, unknown>) {
    return createFileExplorer(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'files') {
      try {
        this.instance.setFiles(JSON.parse(next ?? '[]') as FileEntry[]);
      } catch {
        // Malformed JSON: keep the current files.
      }
    } else if (name === 'view') this.instance.setView(next === 'grid' ? 'grid' : 'list');
    else if (name === 'folder') this.instance.open(next || '/');
    else super.attributeChangedCallback(name, previous, next);
  }
}

export const defineFileExplorer = () => defineElement('mk-file-explorer', MkFileExplorerElement);
