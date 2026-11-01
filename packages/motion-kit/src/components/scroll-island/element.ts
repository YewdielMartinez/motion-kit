import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createScrollIsland, type ScrollIslandInstance } from './engine';

/**
 * <mk-scroll-island class="mk-scroll-island" style="height: 24rem; overflow: auto">…</mk-scroll-island>
 * or <mk-scroll-island page></mk-scroll-island> for the page. Emits mk:section ({section}).
 */
export class MkScrollIslandElement extends MkElement<ScrollIslandInstance> {
  static options: Record<string, OptionType> = { sections: 'string', reach: 'number', idle: 'number', persistent: 'boolean', page: 'boolean' };

  protected create(options: Record<string, unknown>) {
    return createScrollIsland(options.page ? document.documentElement : this, options);
  }
}

export const defineScrollIsland = () => defineElement('mk-scroll-island', MkScrollIslandElement);
