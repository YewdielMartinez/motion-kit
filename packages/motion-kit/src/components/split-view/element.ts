import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createSplitView, type SplitViewInstance } from './engine';

/**
 * <mk-split-view class="mk-split-view" ratio="0.35" stack-below="640" labels="Bandeja,Mensaje">
 *   <section>…</section><section>…</section>
 * </mk-split-view>. Emits mk:resize and mk:collapse from its separator.
 */
export class MkSplitViewElement extends MkElement<SplitViewInstance> {
  static options: Record<string, OptionType> = {
    orientation: 'string',
    ratio: 'number',
    min: 'number',
    collapsible: 'string',
    stackBelow: 'number',
    storageKey: 'string',
    labels: 'list',
  };

  protected create(options: Record<string, unknown>) {
    const raw = this.getAttribute('collapsible');
    const collapsible = raw === null || raw === '' || raw === 'true' ? true : raw === 'false' ? false : raw === 'start' || raw === 'end' ? raw : true;
    const labels = Array.isArray(options.labels) && options.labels.length === 2 ? (options.labels as [string, string]) : undefined;
    return createSplitView(this, { ...options, collapsible, labels });
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'ratio' && next !== null && Number.isFinite(Number(next))) this.instance.setRatio(Number(next));
    else super.attributeChangedCallback(name, previous, next);
  }
}

export const defineSplitView = () => defineElement('mk-split-view', MkSplitViewElement);
