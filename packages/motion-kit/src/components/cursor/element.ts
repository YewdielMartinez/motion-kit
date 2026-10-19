import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createCursor, type CursorInstance, type CursorOptions, type CursorVariant } from './engine';

/**
 * <mk-cursor></mk-cursor>                                   Dousan's glass chip (once per page)
 * <mk-cursor variant="dot" text="Scroll" arrows="y"></mk-cursor>  Siena's dot, inside its parent
 * zone="#hero" picks another zone.
 */
export class MkCursorElement extends MkElement<CursorInstance> {
  static options: Record<string, OptionType> = { variant: 'string', text: 'string', arrows: 'string', zone: 'string' };

  protected create(options: Record<string, unknown>) {
    const zone = typeof options.zone === 'string' ? document.querySelector(options.zone) : undefined;
    return createCursor(this, {
      variant: options.variant as CursorVariant | undefined,
      text: options.text as string | undefined,
      arrows: options.arrows as CursorOptions['arrows'],
      zone,
    });
  }
}

export const defineCursor = () => defineElement('mk-cursor', MkCursorElement);
