import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createLoadingButton, type LoadingButtonInstance, type LoadingState } from './engine';

/**
 * <mk-loading-button><button class="mk-button">Guardar</button></mk-loading-button>
 * The `state` attribute (idle | loading | success | error) drives it from outside; run(action) walks the states.
 * Emits mk:state-change ({state}).
 */
export class MkLoadingButtonElement extends MkElement<LoadingButtonInstance> {
  static options: Record<string, OptionType> = { labels: 'json', compact: 'boolean', resetAfter: 'number', state: 'string' };

  protected create(options: Record<string, unknown>) {
    const { state, ...rest } = options as { state?: LoadingState };
    const instance = createLoadingButton(this, rest);
    if (state) instance.setState(state);
    return instance;
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'state') this.instance.setState((next as LoadingState) || 'idle');
    else super.attributeChangedCallback(name, previous, next);
  }

  run(action: () => unknown) {
    return this.instance?.run(action) ?? Promise.resolve(false);
  }

  get state() {
    return this.instance?.state ?? 'idle';
  }
}

export const defineLoadingButton = () => defineElement('mk-loading-button', MkLoadingButtonElement);
