import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createNav, type NavInstance, type NavStyle, type NavStyleAlias } from './engine';

/**
 * <mk-nav class="mk-nav mk-nav--pills" nav-style="pills" [accent] [dividers="false"] [reveal] [storage-key="mi-app-nav"]>
 *   <div class="mk-nav__buttons"><a class="mk-nav__button" href="/">…</a></div>
 * </mk-nav>
 * Emits `mk:navigate` (detail: index, value, item, originalEvent) on click.
 */
export class MkNavElement extends MkElement<NavInstance> {
  static options: Record<string, OptionType> = { navStyle: 'string', accent: 'boolean', dividers: 'boolean', reveal: 'boolean', storageKey: 'string' };

  protected create(options: Record<string, unknown>) {
    return createNav(this, {
      style: options.navStyle as NavStyle | NavStyleAlias | undefined,
      accent: options.accent as boolean | undefined,
      dividers: options.dividers as boolean | undefined,
      reveal: Boolean(options.reveal),
      storageKey: options.storageKey as string | undefined,
    });
  }

  // Style, accent and dividers change in place: rebuilding would replay the reveal.
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'nav-style' && next) this.instance.setStyle(next as NavStyle | NavStyleAlias);
    else if (name === 'accent') this.instance.setAccent(next !== null && next !== 'false');
    else if (name === 'dividers') this.instance.setDividers(next !== 'false');
    else super.attributeChangedCallback(name, previous, next);
  }

  select(target: number | string) {
    this.instance?.select(target);
  }

  setStyle(style: NavStyle | NavStyleAlias) {
    this.instance?.setStyle(style);
  }
}

export const defineNav = () => defineElement('mk-nav', MkNavElement);
