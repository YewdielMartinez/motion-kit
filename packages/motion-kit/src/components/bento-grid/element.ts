import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createBentoGrid, type BentoGridInstance, type BentoGridOptions } from './engine';

export class MkBentoGridElement extends MkElement<BentoGridInstance> {
  static options: Record<string, OptionType> = {"columns":"number","gap":"number","filter":"string","duration":"number"};
  protected create(options: Record<string, unknown>) { return createBentoGrid(this, options); }
  setOptions(options: Partial<BentoGridOptions>) { this.instance?.setOptions(options); }

  refresh() { this.instance?.refresh(); }
  setFilter(filter: string | null) { this.instance?.setFilter(filter); }
  reorder(keys: string[]) { this.instance?.reorder(keys); }
  mutate(change: () => void) { this.instance?.mutate(change); }
  get filter() { return this.instance?.filter ?? null; }
  get keys() { return this.instance?.keys ?? []; }
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.isConnected || !this.instance) return;
    const option = name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
    const defaults: Record<string, unknown> = {"columns":3,"gap":12,"filter":null,"duration":0.55};
    this.instance.setOptions({ [option]: this.options[option] ?? defaults[option] });
  }
}
export const defineBentoGrid = () => defineElement('mk-bento-grid', MkBentoGridElement);
