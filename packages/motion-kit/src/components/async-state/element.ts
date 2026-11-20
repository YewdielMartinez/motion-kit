import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createAsyncState, type AsyncRunOptions, type AsyncStateDetail, type AsyncStateInstance, type AsyncStateName, type AsyncStateVariant } from './engine';

/**
 * <mk-async-state class="mk-async-state" state="loading" skeleton="card">
 *   <ul slot="ready">…</ul>               <!-- or any child without a slot: that is the content -->
 *   <p slot="error">…</p> <div slot="loading">…</div> <div slot="empty">…</div>   <!-- optional: the kit's own are built otherwise -->
 * </mk-async-state>
 * `state` (loading | error | empty | ready), variant="plain|card", labels='{"errorTitle":"…"}', duration, blur and min-loading
 * change in place; skeleton, lines, animation and illustration rebuild the built-in panels (in the state it was in).
 * run(promise, { isEmpty, render }) walks loading → ready | empty | error. Emits mk:state-change ({state, previous}),
 * mk:retry (cancelable: preventDefault keeps it from running the last work again) and mk:action ({id}).
 */
export class MkAsyncStateElement extends MkElement<AsyncStateInstance> {
  static options: Record<string, OptionType> = { state: 'string', skeleton: 'string', lines: 'number', animation: 'string', illustration: 'string', labels: 'json', variant: 'string', duration: 'number', blur: 'number', minLoading: 'number' };

  /** The state a rebuild (a changed skeleton, lines, animation or illustration) starts from. */
  private keep: AsyncStateName | null = null;

  protected create(options: Record<string, unknown>) {
    const state = this.keep ?? (options.state as AsyncStateName | undefined);
    this.keep = null;
    return createAsyncState(this, { ...options, state });
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'state') this.instance.setState((next ?? 'ready') as AsyncStateName);
    else if (name === 'variant') this.instance.setVariant((next ?? 'plain') as AsyncStateVariant);
    else if (name === 'labels') this.instance.setLabels((this.options.labels as Record<string, string> | undefined) ?? {});
    else if (name === 'duration') this.instance.setDuration(Number(next ?? 0.3));
    else if (name === 'min-loading') this.instance.setMinLoading(Number(next ?? 0));
    else if (name === 'blur') this.instance.setBlur(Number(next ?? 8));
    else {
      // skeleton, lines, animation and illustration build panels: the engine restarts in the state it was in.
      this.keep = this.instance.state;
      super.attributeChangedCallback(name, previous, next);
    }
  }

  setState(state: AsyncStateName, detail?: AsyncStateDetail) {
    this.instance?.setState(state, detail);
  }

  run<T>(work: Promise<T> | (() => Promise<T> | T), options?: AsyncRunOptions<T>) {
    return this.instance?.run(work, options) ?? Promise.resolve({ ok: false, state: 'ready' as AsyncStateName });
  }

  get state(): AsyncStateName {
    return this.instance?.state ?? 'ready';
  }
}

export const defineAsyncState = () => defineElement('mk-async-state', MkAsyncStateElement);
