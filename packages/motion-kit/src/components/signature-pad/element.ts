import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createSignaturePad, type SignatureData, type SignatureExportOptions, type SignaturePNGOptions, type SignaturePadInstance, type SignaturePadOptions } from './engine';

/** Light-DOM element. `data` accepts versioned JSON; mk:change carries data and history state. */
export class MkSignaturePadElement extends MkElement<SignaturePadInstance> {
  static options: Record<string, OptionType> = {
    data: 'json', label: 'string', hint: 'string', placeholder: 'string', color: 'string', width: 'number',
    disabled: 'boolean', readOnly: 'boolean', toolbar: 'boolean', name: 'string', historyLimit: 'number',
  };
  private saved: SignatureData | undefined;

  protected create(options: Record<string, unknown>) {
    return createSignaturePad(this, { ...options, data: options.data ?? this.saved } as SignaturePadOptions);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance || !this.isConnected) return;
    if (name === 'disabled') { this.instance.setDisabled(next !== null && next !== 'false'); return; }
    if (name === 'read-only') { this.instance.setReadOnly(next !== null && next !== 'false'); return; }
    if (name === 'data') {
      try { this.instance.importData(next === null ? { version: 1, strokes: [] } : JSON.parse(next), false); }
      catch { /* Invalid JSON leaves the signature untouched. */ }
      return;
    }
    this.saved = this.instance.exportData();
    // Preserve live edits when an unrelated option changes, even with initial data markup.
    this.instance.destroy();
    this.instance = createSignaturePad(this, { ...this.options, data: this.saved } as SignaturePadOptions);
  }

  disconnectedCallback() {
    this.saved = this.instance?.exportData() ?? this.saved;
    super.disconnectedCallback();
  }

  connectedCallback() {
    if (!this.instance) this.instance = createSignaturePad(this, { ...this.options, data: this.saved ?? this.options.data } as SignaturePadOptions);
  }

  get data(): SignatureData {
    if (this.instance) return this.instance.exportData();
    return this.saved ? { version: 1, strokes: this.saved.strokes.map((stroke) => ({ ...stroke, points: stroke.points.map((point) => ({ ...point })) })) } : { version: 1, strokes: [] };
  }
  set data(value: SignatureData) { this.importData(value); }
  get isEmpty() { return this.instance?.isEmpty ?? !this.saved?.strokes.length; }
  get canUndo() { return this.instance?.canUndo ?? false; }
  get canRedo() { return this.instance?.canRedo ?? false; }
  undo() { this.instance?.undo(); }
  redo() { this.instance?.redo(); }
  clear() { this.instance?.clear(); }
  importData(value: unknown, notify = true) { return this.instance?.importData(value, notify) ?? false; }
  exportData() { return this.instance?.exportData() ?? this.data; }
  exportSVG(options?: SignatureExportOptions) { return this.instance?.exportSVG(options) ?? ''; }
  exportPNG(options?: SignaturePNGOptions) { return this.instance?.exportPNG(options) ?? Promise.resolve(null); }
}

export const defineSignaturePad = () => defineElement('mk-signature-pad', MkSignaturePadElement);
