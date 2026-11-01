import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createDrilldownMenu, type DrilldownMenuInstance, type DrilldownMenuItem, type DrilldownMenuOptions } from './engine';

/** Light DOM action menu; items/path accept JSON. Emits mk:select and mk:path-change. */
export class MkDrilldownMenuElement extends MkElement<DrilldownMenuInstance> {
  static options: Record<string, OptionType> = { items: 'json', path: 'json', label: 'string', backLabel: 'string', emptyText: 'string' };
  private pendingItems: DrilldownMenuItem[] | undefined;
  private pendingPath: string[] | undefined;

  protected create(options: Record<string, unknown>) {
    return createDrilldownMenu(this, {
      ...options,
      ...(this.pendingItems !== undefined ? { items: this.pendingItems } : {}),
      ...(this.pendingPath !== undefined ? { path: this.pendingPath } : {}),
    } as DrilldownMenuOptions);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next) return;
    if (name === 'items' || name === 'path') {
      try {
        const value: unknown = JSON.parse(next ?? '[]');
        if (!Array.isArray(value)) return;
        if (name === 'items') {
          this.pendingItems = value as DrilldownMenuItem[];
          this.instance?.setItems(this.pendingItems);
        } else {
          this.pendingPath = value as string[];
          this.instance?.setPath(this.pendingPath);
        }
      } catch {
        // Invalid JSON leaves the last valid data and path intact.
      }
    } else if (this.instance) {
      const { label, backLabel, emptyText } = this.options;
      this.instance.update({ label, backLabel, emptyText } as DrilldownMenuOptions);
    }
  }

  get items() { return this.pendingItems ?? (this.options.items as DrilldownMenuItem[] | undefined) ?? []; }
  set items(items: DrilldownMenuItem[]) {
    this.pendingItems = items;
    this.instance?.setItems(items);
  }
  get path() { return this.instance?.path ?? this.pendingPath ?? (this.options.path as string[] | undefined) ?? []; }
  set path(path: string[]) {
    this.pendingPath = path;
    this.instance?.setPath(path);
  }
  open(id: string) { return this.instance?.open(id) ?? false; }
  back() { return this.instance?.back() ?? false; }
  root() { this.instance?.root(); }
  reset() { this.instance?.reset(); }
  setItems(items: DrilldownMenuItem[]) { this.items = items; }
  setPath(path: string[]) { this.path = path; }
  focusItem(id: string) { this.instance?.focusItem(id); }
}

export const defineDrilldownMenu = () => defineElement('mk-drilldown-menu', MkDrilldownMenuElement);
