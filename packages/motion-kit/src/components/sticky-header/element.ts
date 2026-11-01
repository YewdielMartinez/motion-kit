import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createStickyHeader, type StickyHeaderInstance, type StickyHeaderOptions } from './engine';

export class MkStickyHeaderElement extends MkElement<StickyHeaderInstance> {
  static options: Record<string, OptionType> = {"scroller":"string","expandedHeight":"number","compactHeight":"number","threshold":"number","range":"number","top":"number","disabled":"boolean"};
  protected create(options: Record<string, unknown>) { return createStickyHeader(this, options); }
  setOptions(options: Partial<StickyHeaderOptions>) { this.instance?.setOptions(options); }

  update() { this.instance?.update(); }
  get compact() { return this.instance?.compact ?? false; }
  get progress() { return this.instance?.progress ?? 0; }
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.isConnected || !this.instance) return;
    const option = name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
    const defaults: Record<string, unknown> = {"scroller":null,"expandedHeight":104,"compactHeight":64,"threshold":8,"range":96,"top":0,"disabled":false};
    this.instance.setOptions({ [option]: this.options[option] ?? defaults[option] });
  }
}
export const defineStickyHeader = () => defineElement('mk-sticky-header', MkStickyHeaderElement);
