import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createFuseButton, type FuseBloomItem, type FuseButtonInstance, type FuseButtonLabels, type FuseButtonOptions } from './engine';

/**
 * <mk-fuse-button class="mk-fuse-button" mode="split" labels='{"primary":"Eliminar"}'></mk-fuse-button>
 * <mk-fuse-button class="mk-fuse-button" mode="bloom" layout="stack" items='[{"id":"a","label":"playa.jpg","image":"…"}]'
 *   labels='{"primary":"Subir {count} fotos"}'></mk-fuse-button>
 * Attributes: mode (fuse|split|bloom), labels (JSON), reset-after, gap, height, tone (neutral|danger), align,
 * surface-color, primary-color, text-color, primary-text-color, success-color, goo-strength, duration, disabled;
 * bloom: items (JSON), layout (list|grid|stack), trigger (click|hold), side (top|bottom|auto), columns,
 * secondary (JSON), close-button, icon, selectable, close-on-select, panel-color, item-color, warn-color.
 * Events: mk:confirm (cancelable; detail.waitUntil(promise) keeps the spinner until it settles,
 * detail.progress(0…1) fills the bloom pill), mk:cancel, mk:state ({ state }); bloom: mk:select, mk:remove, mk:secondary.
 * Buttons inside it are a no-JS fallback (data-mk-fuse="primary|secondary|confirm" names them).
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
    items: 'json',
    layout: 'string',
    trigger: 'string',
    side: 'string',
    columns: 'number',
    secondary: 'json',
    closeButton: 'boolean',
    icon: 'string',
    selectable: 'boolean',
    closeOnSelect: 'boolean',
    panelColor: 'string',
    itemColor: 'string',
    warnColor: 'string',
  };

  protected create(options: Record<string, unknown>) {
    return createFuseButton(this, {
      ...(options as FuseButtonOptions),
      labels: options.labels as FuseButtonLabels | undefined,
      items: Array.isArray(options.items) ? (options.items as FuseBloomItem[]) : undefined,
      secondary: Array.isArray(options.secondary) ? (options.secondary as FuseButtonOptions['secondary']) : undefined,
    });
  }

  // disabled and items change in place: rebuilding would drop the state.
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'disabled') this.instance.setDisabled(next !== null && next !== 'false');
    else if (name === 'items') {
      const items = this.options.items;
      this.instance.setItems(Array.isArray(items) ? (items as FuseBloomItem[]) : []);
    } else super.attributeChangedCallback(name, previous, next);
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

  setItems(items: FuseBloomItem[]) {
    this.instance?.setItems(items);
  }

  /** Not `remove`: that is the element's own DOM method. */
  removeItem(id: string) {
    this.instance?.remove(id);
  }

  setProgress(value: number) {
    this.instance?.setProgress(value);
  }

  get items() {
    return this.instance?.items ?? [];
  }

  get state() {
    return this.instance?.state ?? 'idle';
  }
}

export const defineFuseButton = () => defineElement('mk-fuse-button', MkFuseButtonElement);
