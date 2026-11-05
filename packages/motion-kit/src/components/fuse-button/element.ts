import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createFuseButton, type FuseButtonInstance } from './engine';

/** <mk-fuse-button></mk-fuse-button> */
export class MkFuseButtonElement extends MkElement<FuseButtonInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createFuseButton(this, options);
  }
}

export const defineFuseButton = () => defineElement('mk-fuse-button', MkFuseButtonElement);
