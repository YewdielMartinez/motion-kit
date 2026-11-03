import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createScrollArea, type ScrollAreaInstance, type ScrollAreaOptions } from './engine';

/** `fade` / `back-to-top`: present or "true" → true, "false" → false, a number → that many px. */
const flagOrNumber = (raw: unknown): boolean | number | undefined => {
  if (raw === undefined) return undefined;
  const text = String(raw).trim();
  if (text === '' || text === 'true') return true;
  if (text === 'false') return false;
  const value = Number(text);
  return Number.isFinite(value) ? value : true;
};

/**
 * <mk-scroll-area class="mk-scroll-area" style="height: 20rem" back-to-top>…</mk-scroll-area>
 * Its content is wrapped in the viewport. Emits mk:scroll ({x, y}).
 */
export class MkScrollAreaElement extends MkElement<ScrollAreaInstance> {
  static options: Record<string, OptionType> = {
    visibility: 'string',
    axis: 'string',
    idle: 'number',
    fade: 'string',
    backToTop: 'string',
    label: 'string',
    focusable: 'boolean',
    decorative: 'boolean',
  };

  protected create(options: Record<string, unknown>) {
    return createScrollArea(this, { ...options, fade: flagOrNumber(options.fade), backToTop: flagOrNumber(options.backToTop) } as ScrollAreaOptions);
  }
}

export const defineScrollArea = () => defineElement('mk-scroll-area', MkScrollAreaElement);
