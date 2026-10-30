import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createResizablePanel, type ResizablePanelInstance } from './engine';

/**
 * <mk-resizable-panel class="mk-resizable-panel" sizes="25,75" collapsible="0" storage-key="layout">
 *   <aside data-min="15">…</aside><main>…</main>
 * </mk-resizable-panel>. Emits mk:resize ({sizes}) and mk:collapse ({index, collapsed}).
 */
export class MkResizablePanelElement extends MkElement<ResizablePanelInstance> {
  static options: Record<string, OptionType> = {
    orientation: 'string',
    sizes: 'list',
    min: 'number',
    max: 'number',
    collapsible: 'list',
    collapsed: 'list',
    step: 'number',
    storageKey: 'string',
    handleButtons: 'boolean',
    labels: 'list',
  };

  protected create(options: Record<string, unknown>) {
    const numbers = (value: unknown) => (Array.isArray(value) ? value.map(Number).filter(Number.isFinite) : undefined);
    return createResizablePanel(this, { ...options, sizes: numbers(options.sizes), collapsible: numbers(options.collapsible), collapsed: numbers(options.collapsed) });
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'orientation') this.instance.setOrientation(next === 'vertical' ? 'vertical' : 'horizontal');
    else if (name === 'sizes') this.instance.setSizes((next ?? '').split(',').map(Number).filter(Number.isFinite));
    else super.attributeChangedCallback(name, previous, next);
  }
}

export const defineResizablePanel = () => defineElement('mk-resizable-panel', MkResizablePanelElement);
