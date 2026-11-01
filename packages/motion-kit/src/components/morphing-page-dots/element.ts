import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createMorphingPageDots, type MorphingPageDotsInstance } from './engine';

export class MkMorphingPageDotsElement extends MkElement<MorphingPageDotsInstance> {
  static options: Record<string, OptionType> = { count: 'number', value: 'number', label: 'string', labels: 'json', pageIds: 'json', disabled: 'boolean' };
  private retained: number | undefined;
  protected create(options: Record<string, unknown>) { return createMorphingPageDots(this, { ...options, ...(this.retained === undefined ? {} : { value: this.retained }) }); }
  disconnectedCallback() { this.retained = this.instance?.value ?? this.retained; super.disconnectedCallback(); }
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    const focusIndex = [...this.querySelectorAll('button')].findIndex((button) => button === document.activeElement);
    if (previous !== next) this.retained = name === 'value' ? undefined : this.instance?.value ?? this.retained;
    super.attributeChangedCallback(name, previous, next);
    if (focusIndex >= 0) { const buttons = this.querySelectorAll('button'); buttons[Math.min(focusIndex, buttons.length - 1)]?.focus({ preventScroll: true }); }
  }
}
export const defineMorphingPageDots = () => defineElement('mk-morphing-page-dots', MkMorphingPageDotsElement);
