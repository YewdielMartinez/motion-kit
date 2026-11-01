import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createScrollPreviewDock, type ScrollPreviewDockInstance, type ScrollPreviewDockOptions, type ScrollPreviewDockItem } from './engine';

export class MkScrollPreviewDockElement extends MkElement<ScrollPreviewDockInstance> {
  static options: Record<string, OptionType> = {"items":"json","scroller":"string","offset":"number","label":"string","disabled":"boolean"};
  protected create(options: Record<string, unknown>) { return createScrollPreviewDock(this, options); }
  setOptions(options: Partial<ScrollPreviewDockOptions>) { this.instance?.setOptions(options); }

  select(id: string) { this.instance?.select(id); }
  update() { this.instance?.update(); }
  get value() { return this.instance?.value ?? ''; }
  set items(value: ScrollPreviewDockItem[]) { this.instance?.setOptions({ items: value }); }
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.isConnected || !this.instance) return;
    const option = name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
    const defaults: Record<string, unknown> = {"items":[],"scroller":null,"offset":0,"label":"Explorar secciones","disabled":false};
    this.instance.setOptions({ [option]: this.options[option] ?? defaults[option] });
  }
}
export const defineScrollPreviewDock = () => defineElement('mk-scroll-preview-dock', MkScrollPreviewDockElement);
