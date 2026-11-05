import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createFadeContent, type FadeContentInstance } from './engine';

/** <mk-fade-content></mk-fade-content> */
export class MkFadeContentElement extends MkElement<FadeContentInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createFadeContent(this, options);
  }
}

export const defineFadeContent = () => defineElement('mk-fade-content', MkFadeContentElement);
