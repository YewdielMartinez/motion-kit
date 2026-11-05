import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createLiquidGlass, type LiquidGlassInstance, type LiquidGlassOptions } from './engine';

/**
 * <mk-liquid-glass class="mk-liquid-glass mk-liquid-glass--pill" thickness="40" ior="1.9">…</mk-liquid-glass>
 * Attributes change the glass in place (no new engine); `movable` and `label`
 * recreate it. A movable lens emits mk:move ({x, y}).
 */
export class MkLiquidGlassElement extends MkElement<LiquidGlassInstance> {
  static options: Record<string, OptionType> = {
    thickness: 'number',
    bezel: 'number',
    ior: 'number',
    blur: 'number',
    specularOpacity: 'number',
    specularSaturation: 'number',
    tint: 'string',
    tintOpacity: 'number',
    surface: 'string',
    scale: 'number',
    radius: 'number',
    lightAngle: 'number',
    fallback: 'string',
    movable: 'boolean',
    label: 'string',
  };

  protected create(options: Record<string, unknown>) {
    return createLiquidGlass(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'movable' || name === 'label') {
      super.attributeChangedCallback(name, previous, next);
      return;
    }
    // Every option, with the ones whose attribute is gone back to their defaults.
    const all = Object.fromEntries(Object.keys(MkLiquidGlassElement.options).map((key) => [key, undefined]));
    this.instance.setOptions({ ...all, ...this.options } as LiquidGlassOptions);
  }

  get mode() {
    return this.instance?.mode ?? 'fallback';
  }
}

export const defineLiquidGlass = () => defineElement('mk-liquid-glass', MkLiquidGlassElement);
