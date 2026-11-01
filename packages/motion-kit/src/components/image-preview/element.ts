import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createImagePreview, type ImagePreviewInstance } from './engine';

/**
 * <mk-image-preview class="mk-image-preview">
 *   <button data-mk-image data-mk-src="/big/1.jpg" data-mk-caption="Atardecer"><img src="/thumb/1.jpg" alt="Atardecer en la sierra"></button>
 * </mk-image-preview>
 * Emits mk:open, mk:change ({index, previous}) and mk:close.
 */
export class MkImagePreviewElement extends MkElement<ImagePreviewInstance> {
  static options: Record<string, OptionType> = { loop: 'boolean', strip: 'boolean', labels: 'json' };

  protected create(options: Record<string, unknown>) {
    return createImagePreview(this, options);
  }

  open(index?: number) {
    this.instance?.open(index);
  }

  close() {
    this.instance?.close();
  }
}

export const defineImagePreview = () => defineElement('mk-image-preview', MkImagePreviewElement);
