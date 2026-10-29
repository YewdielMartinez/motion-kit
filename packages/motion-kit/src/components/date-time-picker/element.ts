import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createDateTimePicker, type DateTimePickerInstance } from './engine';

/** <mk-date-time-picker></mk-date-time-picker> */
export class MkDateTimePickerElement extends MkElement<DateTimePickerInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createDateTimePicker(this, options);
  }
}

export const defineDateTimePicker = () => defineElement('mk-date-time-picker', MkDateTimePickerElement);
