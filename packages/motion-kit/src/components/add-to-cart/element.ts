import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createAddToCart, type AddToCartInstance } from './engine';

/**
 * <mk-add-to-cart class="mk-add-to-cart" target="#carrito"><button>Agregar</button></mk-add-to-cart>
 * Packs the product's [data-mk-cart-image] and flies it to the cart (variant="dot": a circle instead of the box; dot="image" puts the picture in it).
 * Emits mk:add and mk:land ({count}).
 */
export class MkAddToCartElement extends MkElement<AddToCartInstance> {
  static options: Record<string, OptionType> = { target: 'string', image: 'string', quantity: 'number', count: 'number', label: 'string', variant: 'string', dot: 'string' };

  protected create(options: Record<string, unknown>) {
    return createAddToCart(this, options);
  }

  /** variant and dot change in place (a flight in the air is not cut); the rest recreates the engine. */
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (name === 'variant' || name === 'dot') {
      if (previous === next || !this.instance) return;
      if (name === 'variant') this.instance.setVariant(next === 'dot' ? 'dot' : 'box');
      else this.instance.setDot(next === 'image' ? 'image' : 'plain');
      return;
    }
    super.attributeChangedCallback(name, previous, next);
  }

  get count() {
    return this.instance?.count ?? 0;
  }
}

export const defineAddToCart = () => defineElement('mk-add-to-cart', MkAddToCartElement);
