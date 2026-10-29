import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createRichTextEditor, type RichTextEditorInstance } from './engine';

/** <mk-rich-text-editor></mk-rich-text-editor> */
export class MkRichTextEditorElement extends MkElement<RichTextEditorInstance> {
  static options: Record<string, OptionType> = {};

  protected create(options: Record<string, unknown>) {
    return createRichTextEditor(this, options);
  }
}

export const defineRichTextEditor = () => defineElement('mk-rich-text-editor', MkRichTextEditorElement);
