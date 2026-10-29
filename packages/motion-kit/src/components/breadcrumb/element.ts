import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createBreadcrumb, type BreadcrumbInstance, type BreadcrumbItem } from './engine';

/**
 * <mk-breadcrumb class="mk-breadcrumb" items='[{"label":"Inicio","href":"/"},{"label":"Proyectos","href":"/p"},{"label":"Melon"}]'>
 * </mk-breadcrumb> — or authored <a>/<span> children. Emits mk:navigate ({item, index}, cancelable).
 */
export class MkBreadcrumbElement extends MkElement<BreadcrumbInstance> {
  static options: Record<string, OptionType> = { items: 'json', label: 'string', maxItems: 'number' };

  protected create(options: Record<string, unknown>) {
    return createBreadcrumb(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'items') {
      try {
        this.instance.setItems(JSON.parse(next ?? '[]') as BreadcrumbItem[]);
      } catch {
        // Malformed JSON: keep the current path.
      }
    } else super.attributeChangedCallback(name, previous, next);
  }
}

export const defineBreadcrumb = () => defineElement('mk-breadcrumb', MkBreadcrumbElement);
