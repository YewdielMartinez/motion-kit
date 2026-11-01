import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createBadgeButton, type BadgeButtonInstance } from './engine';

export class MkBadgeButtonElement extends MkElement<BadgeButtonInstance> {
  static options: Record<string, OptionType> = { label: 'string', count: 'number', step: 'number', hideZero: 'boolean', max: 'number' };
  private retained: number | undefined;
  protected create(options: Record<string, unknown>) { return createBadgeButton(this, { ...options, ...(this.retained === undefined ? {} : { count: this.retained }) }); }
  disconnectedCallback() { this.retained = this.instance?.count ?? this.retained; super.disconnectedCallback(); }
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    const focused = this.contains(document.activeElement);
    if (previous !== next) this.retained = name === 'count' ? undefined : this.instance?.count ?? this.retained;
    super.attributeChangedCallback(name, previous, next);
    if (focused) this.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  }
}
export const defineBadgeButton = () => defineElement('mk-badge-button', MkBadgeButtonElement);
