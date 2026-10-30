import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createRichTextEditor, type RichCommand, type RichTextEditorInstance } from './engine';

/**
 * <mk-rich-text-editor class="mk-rich-text-editor" name="cuerpo" max-length="500" placeholder="Cuenta tu idea…">
 *   <p>Contenido <strong>inicial</strong></p>
 * </mk-rich-text-editor>. Emits mk:change ({html, text}).
 */
export class MkRichTextEditorElement extends MkElement<RichTextEditorInstance> {
  static options: Record<string, OptionType> = {
    value: 'string',
    placeholder: 'string',
    toolbar: 'list',
    maxLength: 'number',
    counter: 'string',
    name: 'string',
    label: 'string',
    readOnly: 'boolean',
    markdown: 'boolean',
  };

  protected create(options: Record<string, unknown>) {
    const counter = options.counter === 'false' ? false : options.counter === 'characters' ? 'characters' : options.counter === 'words' ? 'words' : undefined;
    return createRichTextEditor(this, { ...options, counter, toolbar: options.toolbar as Array<RichCommand | '|'> | undefined });
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'value') this.instance.setValue(next ?? '');
    else super.attributeChangedCallback(name, previous, next);
  }
}

export const defineRichTextEditor = () => defineElement('mk-rich-text-editor', MkRichTextEditorElement);
