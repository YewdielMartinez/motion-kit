import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createSaveStatus, type SaveState, type SaveStatusDetail, type SaveStatusInstance, type SaveStatusSize, type SaveStatusVariant } from './engine';

/**
 * <mk-save-status class="mk-save-status" state="saved"></mk-save-status>
 * `state` (idle | dirty | saving | saved | error), size="sm|md|lg", variant="pill|plain", labels='{"saved":"Saved"}',
 * show-time, locale and saved-at (an ISO date) change in place. track(promise) and schedule(fn, delay) drive it.
 * Emits mk:state-change ({state, previous}) and mk:retry (cancelable: preventDefault keeps it from re-running the last save).
 */
export class MkSaveStatusElement extends MkElement<SaveStatusInstance> {
  static options: Record<string, OptionType> = { state: 'string', size: 'string', variant: 'string', labels: 'json', savedAt: 'string', showTime: 'boolean', locale: 'string', minSaving: 'number', delay: 'number' };

  protected create(options: Record<string, unknown>) {
    return createSaveStatus(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'state') this.instance.setState((next ?? 'idle') as SaveState, { at: (this.options.savedAt as string | undefined) ?? undefined });
    else if (name === 'size') this.instance.setSize((next ?? 'md') as SaveStatusSize);
    else if (name === 'variant') this.instance.setVariant((next ?? 'pill') as SaveStatusVariant);
    else if (name === 'labels') this.instance.setLabels((this.options.labels as Record<string, string> | undefined) ?? {});
    else if (name === 'show-time') this.instance.setShowTime(this.options.showTime !== false);
    else if (name === 'locale') this.instance.setLocale(next ?? 'es');
    else if (name === 'delay') this.instance.setDelay(Number(next ?? 800));
    else if (name === 'min-saving') this.instance.setMinSaving(Number(next ?? 400));
    // saved-at is read when a `saved` state begins (the next state attribute change): nothing else to rebuild.
  }

  setState(state: SaveState, detail?: SaveStatusDetail) {
    this.instance?.setState(state, detail);
  }

  track(work: Promise<unknown> | (() => unknown)) {
    return this.instance?.track(work) ?? Promise.resolve(false);
  }

  schedule(work: () => unknown, delay?: number) {
    this.instance?.schedule(work, delay);
  }

  flush() {
    return this.instance?.flush() ?? Promise.resolve(true);
  }

  cancel() {
    this.instance?.cancel();
  }

  get state(): SaveState {
    return this.instance?.state ?? 'idle';
  }
}

export const defineSaveStatus = () => defineElement('mk-save-status', MkSaveStatusElement);
