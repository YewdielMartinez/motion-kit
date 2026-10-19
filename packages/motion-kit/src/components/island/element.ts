import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createIsland, type IslandInstance, type IslandOptions } from './engine';

/**
 * <mk-island [entrance="false|manual"] [close-on-scroll="false"] [close-on-navigate="false"] [focus-on-open="false"]>
 *   <button class="mk-island__backdrop" data-mk-island-close tabindex="-1" aria-label="Cerrar"></button>
 *   <div class="mk-island__shell">…header with [data-mk-island-toggle="menu"]…
 *     <div class="mk-island__content"><div><section data-mk-island-panel="menu">…</section></div></div>
 *   </div>
 * </mk-island>
 * Emits `mk:island` (detail: { active }) when a panel opens or closes.
 */
export class MkIslandElement extends MkElement<IslandInstance> {
  static options: Record<string, OptionType> = {
    entrance: 'string',
    closeOnScroll: 'boolean',
    closeOnNavigate: 'boolean',
    focusOnOpen: 'boolean',
  };

  protected create(options: Record<string, unknown>) {
    const entrance: IslandOptions['entrance'] = options.entrance === 'false' ? false : options.entrance === 'manual' ? 'manual' : true;
    return createIsland(this, {
      entrance,
      closeOnScroll: options.closeOnScroll as boolean | undefined,
      closeOnNavigate: options.closeOnNavigate as boolean | undefined,
      focusOnOpen: options.focusOnOpen as boolean | undefined,
      onChange: (active) => this.dispatchEvent(new CustomEvent('mk:island', { detail: { active }, bubbles: true })),
    });
  }

  open(name?: string) {
    this.instance?.open(name);
  }

  close() {
    this.instance?.close();
  }

  ready() {
    this.instance?.ready();
  }
}

export const defineIsland = () => defineElement('mk-island', MkIslandElement);
