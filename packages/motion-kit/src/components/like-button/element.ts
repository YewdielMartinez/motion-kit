import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createLikeButton, type LikeButtonInstance } from './engine';

/**
 * <mk-like-button class="mk-like-button" count="128"><button></button></mk-like-button>
 * Toggles with a burst; emits mk:change ({liked, count}).
 */
export class MkLikeButtonElement extends MkElement<LikeButtonInstance> {
  static options: Record<string, OptionType> = { liked: 'boolean', count: 'number', label: 'string', hideCount: 'boolean' };

  protected create(options: Record<string, unknown>) {
    // Without a button inside, one is made (and removed again on destroy).
    let made: HTMLButtonElement | null = null;
    if (!this.querySelector('button')) {
      made = document.createElement('button');
      made.type = 'button';
      this.append(made);
    }
    const engine = createLikeButton(this, options);
    if (made) {
      const destroy = engine.destroy;
      engine.destroy = () => {
        destroy();
        made!.remove();
      };
    }
    return engine;
  }

  // Every attribute updates in place: a running like animation is never rebuilt away.
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'liked') this.instance.setLiked(next !== null && next !== 'false', false);
    else if (name === 'count') this.instance.setCount(Number(next));
    else if (name === 'label') this.instance.setLabel(next ?? 'Me gusta');
    else if (name === 'hide-count') this.instance.setHideCount(next !== null && next !== 'false');
    else super.attributeChangedCallback(name, previous, next);
  }

  get liked() {
    return this.instance?.liked ?? false;
  }

  get count() {
    return this.instance?.count ?? 0;
  }
}

export const defineLikeButton = () => defineElement('mk-like-button', MkLikeButtonElement);
