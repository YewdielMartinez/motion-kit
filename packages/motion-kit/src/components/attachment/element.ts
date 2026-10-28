import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createAttachment, type AttachmentInstance, type AttachmentStatus } from './engine';

/**
 * <mk-attachment class="mk-attachment" accept="image/*,.pdf" multiple max-files="4" max-size="5000000"></mk-attachment>
 * Emits mk:files ({added, files}), mk:remove ({file, files}) and mk:reject ({file, code, message}).
 * Changing an attribute keeps the files already chosen.
 */
export class MkAttachmentElement extends MkElement<AttachmentInstance> {
  static options: Record<string, OptionType> = {
    accept: 'string',
    multiple: 'boolean',
    maxFiles: 'number',
    maxSize: 'number',
    disabled: 'boolean',
    name: 'string',
    hint: 'string',
    initialFiles: 'json',
  };

  protected create(options: Record<string, unknown>) {
    return createAttachment(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.isConnected || !this.instance) return;
    const files = this.instance.files;
    this.instance.destroy();
    this.instance = this.create({ ...this.options, initialFiles: files });
  }

  addFiles(files: Iterable<File> | ArrayLike<File>) {
    return this.instance?.addFiles(files) ?? [];
  }

  /** Remove one file (HTMLElement.remove() still removes the element). */
  removeFile(id: string) {
    this.instance?.remove(id);
  }

  setProgress(id: string, value: number, status?: AttachmentStatus) {
    this.instance?.setProgress(id, value, status);
  }

  get files() {
    return this.instance?.files ?? [];
  }
}

export const defineAttachment = () => defineElement('mk-attachment', MkAttachmentElement);
