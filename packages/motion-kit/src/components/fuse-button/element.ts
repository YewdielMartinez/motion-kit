import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createFuseButton, type FuseButtonInstance, type FuseButtonLabels, type FuseButtonOptions } from './engine';

/**
 * <mk-fuse-button class="mk-fuse-button" mode="split" labels='{"primary":"Eliminar"}'></mk-fuse-button>
 * Attributes: mode (fuse|split), labels (JSON), reset-after, gap, height, tone (neutral|danger), align,
 * surface-color, primary-color, text-color, primary-text-color, success-color, goo-strength, duration, disabled.
 * Events: mk:confirm (cancelable; detail.waitUntil(promise) keeps the spinner until it settles), mk:cancel,
 * mk:state ({ state }). Buttons inside it are a no-JS fallback (data-mk-fuse="primary|secondary|confirm" names them).
 */
export class MkFuseButtonElement extends MkElement<FuseButtonInstance> {
  static options: Record<string, OptionType> = {
    mode: 'string',
    labels: 'json',
    resetAfter: 'number',
    gap: 'number',
    height: 'number',
    tone: 'string',
    align: 'string',
    surfaceColor: 'string',
    primaryColor: 'string',
    textColor: 'string',
    primaryTextColor: 'string',
    successColor: 'string',
    gooStrength: 'number',
    duration: 'number',
    disabled: 'boolean',
  };

  protected create(options: Record<string, unknown>) {
    return createFuseButton(this, { ...(options as FuseButtonOptions), labels: options.labels as FuseButtonLabels | undefined });
  }

  // disabled changes in place: rebuilding would drop the state.
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'disabled') this.instance.setDisabled(next !== null && next !== 'false');
    else super.attributeChangedCallback(name, previous, next);
  }

  confirm() {
    return this.instance?.confirm() ?? Promise.resolve(false);
  }

  open() {
    this.instance?.open();
  }

  cancel() {
    this.instance?.cancel();
  }

  reset() {
    this.instance?.reset();
  }

  get state() {
    return this.instance?.state ?? 'idle';
  }
}

export const defineFuseButton = () => defineElement('mk-fuse-button', MkFuseButtonElement);
