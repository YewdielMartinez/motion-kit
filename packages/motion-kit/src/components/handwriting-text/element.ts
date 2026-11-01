import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createHandwritingText, type HandwritingTextInstance } from './engine';

export class MkHandwritingTextElement extends MkElement<HandwritingTextInstance> {
  static options: Record<string, OptionType> = { text: 'string', duration: 'number', autoplay: 'boolean' };
  private retained: string | undefined;
  protected create(options: Record<string, unknown>) { return createHandwritingText(this, { ...options, ...(this.retained === undefined ? {} : { text: this.retained }) }); }
  disconnectedCallback() { this.retained = this.instance?.text ?? this.retained; super.disconnectedCallback(); }
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous !== next) this.retained = name === 'text' ? undefined : this.instance?.text ?? this.retained;
    super.attributeChangedCallback(name, previous, next);
  }
}
export const defineHandwritingText = () => defineElement('mk-handwriting-text', MkHandwritingTextElement);
