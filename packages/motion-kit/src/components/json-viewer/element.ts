import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createJsonViewer, type JsonViewerInstance } from './engine';

/**
 * <mk-json-viewer class="mk-json-viewer" expand-depth="2" search data='{"user":{"name":"Ana","roles":["admin"]}}'></mk-json-viewer>
 * Or the JSON as the element's text. Emits mk:select ({path, value}) and mk:copy ({text, path}).
 */
export class MkJsonViewerElement extends MkElement<JsonViewerInstance> {
  static options: Record<string, OptionType> = {
    data: 'json',
    expandDepth: 'number',
    rootName: 'string',
    search: 'string',
    toolbar: 'boolean',
    sortKeys: 'boolean',
    label: 'string',
  };

  protected create(options: Record<string, unknown>) {
    // search="" (present without text) turns the field on with its default placeholder.
    const search = this.hasAttribute('search') ? (this.getAttribute('search') || true) : undefined;
    return createJsonViewer(this, { ...options, search });
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'data') {
      try {
        this.instance.setData(JSON.parse(next ?? 'null'));
      } catch {
        // Malformed JSON: keep the current data.
      }
    } else super.attributeChangedCallback(name, previous, next);
  }
}

export const defineJsonViewer = () => defineElement('mk-json-viewer', MkJsonViewerElement);
