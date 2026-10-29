import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createStarRating, type StarRatingInstance } from './engine';

/**
 * <mk-star-rating class="mk-star-rating" name="valoracion" value="4" allow-clear></mk-star-rating>
 * readonly with value="4.5" draws a fixed rating. Emits mk:change ({value}).
 */
export class MkStarRatingElement extends MkElement<StarRatingInstance> {
  static options: Record<string, OptionType> = { max: 'number', value: 'number', name: 'string', label: 'string', labels: 'list', readonly: 'boolean', allowClear: 'boolean', disabled: 'boolean' };

  protected create(options: Record<string, unknown>) {
    return createStarRating(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'value') this.instance.setValue(Number(next) || 0);
    else super.attributeChangedCallback(name, previous, next);
  }

  get value() {
    return this.instance?.value ?? 0;
  }
}

export const defineStarRating = () => defineElement('mk-star-rating', MkStarRatingElement);
