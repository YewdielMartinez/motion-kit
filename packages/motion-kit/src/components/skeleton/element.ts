import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createSkeleton, type SkeletonInstance } from './engine';

/**
 * <mk-skeleton class="mk-skeleton" shape="card" label="Cargando perfil">
 *   <article data-mk-skeleton-content>…</article>
 * </mk-skeleton>
 * Loading until `loaded` is set (or `setLoading(false)`); a placeholder is made from `shape`.
 */
export class MkSkeletonElement extends MkElement<SkeletonInstance> {
  static options: Record<string, OptionType> = { loaded: 'boolean', animation: 'string', shape: 'string', lines: 'number', label: 'string' };

  protected create(options: Record<string, unknown>) {
    return createSkeleton(this, { ...options, loading: !options.loaded });
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'loaded') this.instance.setLoading(next === null || next === 'false');
    else super.attributeChangedCallback(name, previous, next);
  }

  setLoading(loading: boolean) {
    this.instance?.setLoading(loading);
  }

  get loading() {
    return this.instance?.loading ?? false;
  }
}

export const defineSkeleton = () => defineElement('mk-skeleton', MkSkeletonElement);
