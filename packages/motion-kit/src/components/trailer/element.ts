import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createTrailer, type TrailerInstance, type TrailerOptions } from './engine';

/** Wrap a consumer-authored native <dialog> containing <video>. */
export class MkTrailerElement extends MkElement<TrailerInstance> {
  static options: Record<string, OptionType> = { autoplay: 'boolean', triggers: 'string', closeOnBackdrop: 'boolean' };
  protected create(options: Record<string, unknown>) {
    return createTrailer(this.querySelector('dialog'), options as TrailerOptions);
  }
  open(origin?: HTMLElement | null) { this.instance?.open(origin); }
  close() { this.instance?.close(); }
}
export const defineTrailer = () => defineElement('mk-trailer', MkTrailerElement);
