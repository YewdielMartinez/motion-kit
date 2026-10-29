import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createEmptyState, type EmptyStateInstance } from './engine';

/**
 * <mk-empty-state class="mk-empty-state" illustration="search" title="Sin resultados"
 *   description="Prueba con otras palabras." actions='[{"id":"clear","label":"Borrar filtros"}]'></mk-empty-state>
 * Emits mk:action ({id}).
 */
export class MkEmptyStateElement extends MkElement<EmptyStateInstance> {
  static options: Record<string, OptionType> = { illustration: 'string', title: 'string', description: 'string', actions: 'json', loop: 'boolean' };

  protected create(options: Record<string, unknown>) {
    return createEmptyState(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'loop') return super.attributeChangedCallback(name, previous, next);
    this.instance.update(this.options);
  }
}

export const defineEmptyState = () => defineElement('mk-empty-state', MkEmptyStateElement);
