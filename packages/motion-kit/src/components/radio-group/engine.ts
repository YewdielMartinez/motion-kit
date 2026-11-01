import { createChoices, type ChoiceInstance, type ChoiceItem, type ChoiceOptions } from './shared';

export interface RadioGroupItem extends ChoiceItem {}
export interface RadioGroupOptions extends Omit<ChoiceOptions, 'variant' | 'caption' | 'eventValue'> {
  /** Pill selectors, descriptive cards, or compact settings rows. */
  variant?: 'pill' | 'card' | 'list';
}
export interface RadioGroupInstance extends ChoiceInstance {}
export function createRadioGroup(root: HTMLElement | null, options: RadioGroupOptions = {}): RadioGroupInstance {
  return createChoices(root, 'radio', options);
}
