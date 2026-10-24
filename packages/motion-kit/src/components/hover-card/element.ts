import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createHoverCard, type HoverCardInstance } from './engine';
/** Light DOM: supply the same child markup shown in the README. */
export class MkHoverCardElement extends MkElement<HoverCardInstance> {
  static options: Record<string, OptionType> = { openDelay: 'number', closeDelay: 'number', placement: 'string' };
  protected create(options: Record<string, unknown>) { return createHoverCard(this, options); }
}
export const defineHoverCard = () => defineElement('mk-hover-card', MkHoverCardElement);
