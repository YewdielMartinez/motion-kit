import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createBlobNav, type BlobNavInstance, type BlobNavItem, type BlobNavOptions } from './engine';

/**
 * <mk-blob-nav class="mk-blob-nav" aria-label="Principal">
 *   <a href="/">Inicio</a><a href="/trabajo">Trabajo</a>…
 * </mk-blob-nav>
 * or items='[{"label":"Inicio","href":"/"}]'. Attributes: initial-active, mode (nav|tabs), label,
 * particle-count, particle-distances ("90, 10"), particle-r, animation-time, time-variance,
 * colors ("#fff, #ccc"), blob-color, text-color, active-text-color, bar-color, height, goo-strength.
 * Emits mk:change ({ index, item, element, originalEvent }). Changing an attribute keeps the chosen item.
 */
export class MkBlobNavElement extends MkElement<BlobNavInstance> {
  static options: Record<string, OptionType> = {
    items: 'json',
    initialActive: 'number',
    mode: 'string',
    label: 'string',
    particleCount: 'number',
    particleDistances: 'list',
    particleR: 'number',
    animationTime: 'number',
    timeVariance: 'number',
    colors: 'list',
    blobColor: 'string',
    textColor: 'string',
    activeTextColor: 'string',
    barColor: 'string',
    height: 'number',
    gooStrength: 'number',
  };

  private kept: number | undefined;

  protected create(options: Record<string, unknown>) {
    const distances = options.particleDistances as string[] | undefined;
    return createBlobNav(this, {
      ...(options as BlobNavOptions),
      items: Array.isArray(options.items) ? (options.items as BlobNavItem[]) : undefined,
      particleDistances: distances?.map(Number).filter(Number.isFinite),
      initialActive: this.kept ?? (options.initialActive as number | undefined),
    });
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    this.kept = name === 'initial-active' ? undefined : this.instance.index;
    super.attributeChangedCallback(name, previous, next);
    this.kept = undefined;
  }

  select(index: number) {
    this.instance?.select(index);
  }

  get index() {
    return this.instance?.index ?? -1;
  }
}

export const defineBlobNav = () => defineElement('mk-blob-nav', MkBlobNavElement);
