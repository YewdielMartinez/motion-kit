import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createFadeContent, type FadeContentInstance } from './engine';

/**
 * <mk-fade-content class="mk-fade-content" blur="12" rise="16" stagger="60">…</mk-fade-content>.
 * Items: children marked data-mk-fade-item (or every child with each-child). once="false" repeats.
 */
export class MkFadeContentElement extends MkElement<FadeContentInstance> {
  static options: Record<string, OptionType> = {
    blur: 'number',
    duration: 'number',
    delay: 'number',
    threshold: 'number',
    initialOpacity: 'number',
    rise: 'number',
    stagger: 'number',
    eachChild: 'boolean',
    once: 'boolean',
    ease: 'string',
    trigger: 'string',
    scrollRoot: 'string',
    rootMargin: 'string',
  };

  protected create(options: Record<string, unknown>) {
    return createFadeContent(this, options);
  }

  play() {
    this.instance?.play();
  }

  reset() {
    this.instance?.reset();
  }
}

export const defineFadeContent = () => defineElement('mk-fade-content', MkFadeContentElement);
