import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createLinkPreview, type LinkPreviewInstance } from './engine';

/**
 * <mk-link-preview class="mk-link-preview" url="https://…" title="…" description="…" image="/thumb.jpg" site-name="Blog"></mk-link-preview>
 * variant="hover" turns it into a link that previews the card (label = link text).
 */
export class MkLinkPreviewElement extends MkElement<LinkPreviewInstance> {
  static options: Record<string, OptionType> = {
    url: 'string',
    title: 'string',
    description: 'string',
    image: 'string',
    imageAlt: 'string',
    siteName: 'string',
    variant: 'string',
    label: 'string',
    target: 'string',
    openDelay: 'number',
    closeDelay: 'number',
    placement: 'string',
  };

  protected create(options: Record<string, unknown>) {
    return createLinkPreview(this, options);
  }
}

export const defineLinkPreview = () => defineElement('mk-link-preview', MkLinkPreviewElement);
