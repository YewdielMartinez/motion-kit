import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createAddToCart, type AddToCartInstance } from './engine';

/**
 * <mk-add-to-cart class="mk-add-to-cart" target="#carrito"><button>Agregar</button></mk-add-to-cart>
 * Packs the product's [data-mk-cart-image] and flies it to the cart. Emits mk:add and mk:land ({count}).
 */
export class MkAddToCartElement extends MkElement<AddToCartInstance> {
  static options: Record<string, OptionType> = { target: 'string', image: 'string', quantity: 'number', count: 'number', label: 'string' };

  protected create(options: Record<string, unknown>) {
    return createAddToCart(this, options);
  }

  get count() {
    return this.instance?.count ?? 0;
  }
}

export const defineAddToCart = () => defineElement('mk-add-to-cart', MkAddToCartElement);
