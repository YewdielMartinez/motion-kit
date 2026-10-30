import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { createRichTextEditor, sanitizeHtml } from '../../src/components/rich-text-editor/engine';
import { RichTextEditor } from '../../src/components/rich-text-editor/react';

let exec: ReturnType<typeof vi.fn>;
beforeEach(() => {
  media.reduced = true;
  exec = vi.fn(() => true);
  Object.defineProperty(document, 'execCommand', { configurable: true, writable: true, value: exec });
  Object.defineProperty(document, 'queryCommandState', { configurable: true, writable: true, value: vi.fn(() => false) });
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
  delete (document as Partial<Document>).execCommand;
  delete (document as Partial<Document>).queryCommandState;
});

const host = (html = '<div class="mk-rich-text-editor"></div>') => mount(html).firstElementChild as HTMLElement;
/** Put the caret at the end of `node`'s text. */
const caretAtEnd = (node: Node) => {
  const range = document.createRange();
  range.setStart(node, node.textContent?.length ?? 0);
  range.collapse(true);
  const selection = window.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
};
const typed = (content: HTMLElement, data: string) => content.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data }));

describe('rich text editor', () => {
  test('cleaning: known tags only, renamed; safe links; no scripts, styles or attributes', () => {
    const dirty = '<h1 style="color:red">Hola</h1><div class="x"><b>fuerte</b> <i>suave</i> <span>texto</span></div><script>alert(1)</script><a href="javascript:alert(1)">mal</a> <a href="https://melonmind.mx" onclick="x()">bien</a><img src=x onerror=alert(1)>';
    expect(sanitizeHtml(dirty)).toBe('<h2>Hola</h2><p><strong>fuerte</strong> <em>suave</em> texto</p>mal <a href="https://melonmind.mx" target="_blank" rel="noopener noreferrer">bien</a>');
  });

  test('a toolbar of named buttons and a writing area; authored content; destroy restores', () => {
    const root = host('<div class="mk-rich-text-editor">\n  <p>Hola <strong>mundo</strong></p>\n</div>');
    const before = root.outerHTML;
    const editor = createRichTextEditor(root, { name: 'cuerpo' });
    const toolbar = root.querySelector('[role="toolbar"]')!;
    const bold = toolbar.querySelector<HTMLButtonElement>('[data-command="bold"]')!;
    expect([bold.getAttribute('aria-label'), bold.getAttribute('aria-pressed'), bold.tabIndex]).toEqual(['Negrita (Ctrl+B)', 'false', 0]);
    expect(toolbar.querySelector<HTMLButtonElement>('[data-command="italic"]')!.tabIndex).toBe(-1);
    const content = editor.element;
    expect([content.getAttribute('role'), content.getAttribute('aria-multiline'), content.contentEditable]).toEqual(['textbox', 'true', 'true']);
    expect(editor.value).toBe('<p>Hola <strong>mundo</strong></p>');
    expect(root.querySelector<HTMLInputElement>('input[type="hidden"][name="cuerpo"]')!.value).toBe('<p>Hola <strong>mundo</strong></p>');
    expect(root.querySelector('[data-mk-rte-counter]')!.textContent).toBe('2 palabras');
    editor.setValue('suelto <em>y</em> más<h3>Título</h3>  ');
    expect(content.innerHTML).toBe('<p>suelto <em>y</em> más</p><h3>Título</h3>');
    editor.setValue('');
    expect(content.hasAttribute('data-empty')).toBe(true);
    editor.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('buttons and shortcuts run their commands; the toolbar moves with the arrows', () => {
    const root = host();
    const editor = createRichTextEditor(root, { value: '<p>Hola</p>' });
    caretAtEnd(editor.element.querySelector('p')!.firstChild!);
    const bold = root.querySelector<HTMLButtonElement>('[data-command="bold"]')!;
    expect(fireEvent.mouseDown(bold)).toBe(false);
    bold.click();
    expect(exec).toHaveBeenCalledWith('bold', false, undefined);
    fireEvent.keyDown(editor.element, { key: 'i', ctrlKey: true });
    expect(exec).toHaveBeenCalledWith('italic', false, undefined);
    fireEvent.keyDown(editor.element, { key: 'X', ctrlKey: true, shiftKey: true });
    expect(exec).toHaveBeenCalledWith('strikeThrough', false, undefined);
    root.querySelector<HTMLButtonElement>('[data-command="h2"]')!.click();
    expect(exec).toHaveBeenCalledWith('formatBlock', false, '<h2>');
    root.querySelector<HTMLButtonElement>('[data-command="ul"]')!.click();
    expect(exec).toHaveBeenCalledWith('insertUnorderedList', false, undefined);
    bold.focus();
    fireEvent.keyDown(bold, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(root.querySelector('[data-command="italic"]'));
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(document.activeElement).toBe(root.querySelector('[data-command="redo"]'));
  });

  test('markdown as you type: "# " makes a title, **bold** and `code` inline', () => {
    const root = host();
    const editor = createRichTextEditor(root, { value: '<p># </p>' });
    const text = editor.element.querySelector('p')!.firstChild!;
    caretAtEnd(text);
    typed(editor.element, ' ');
    expect(exec).toHaveBeenCalledWith('formatBlock', false, '<h2>');
    expect(editor.element.querySelector('p')!.textContent).toBe('');
    editor.setValue('<p>es **muy** fácil y `rápido`</p>');
    const line = editor.element.querySelector('p')!;
    // Caret right after "**muy**".
    const range = document.createRange();
    range.setStart(line.firstChild!, 'es **muy**'.length);
    range.collapse(true);
    window.getSelection()!.removeAllRanges();
    window.getSelection()!.addRange(range);
    typed(editor.element, '*');
    expect(line.querySelector('strong')!.textContent).toBe('muy');
    caretAtEnd(line.lastChild!);
    typed(editor.element, '`');
    expect(line.querySelector('code')!.textContent).toBe('rápido');
    expect(editor.value).toBe('<p>es <strong>muy</strong> fácil y <code>rápido</code></p>');
  });

  test('a paste keeps only safe formatting', () => {
    const root = host();
    const editor = createRichTextEditor(root);
    caretAtEnd(editor.element.querySelector('p')!);
    const event = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent;
    Object.defineProperty(event, 'clipboardData', { value: { getData: (type: string) => (type === 'text/html' ? '<p style="x"><b>Hola</b><script>bad()</script></p>' : '') } });
    editor.element.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(exec).toHaveBeenCalledWith('insertHTML', false, '<p><strong>Hola</strong></p>');
  });

  test('the counter: words, or characters against a limit that turns it red', () => {
    const root = host();
    const onChange = vi.fn();
    const editor = createRichTextEditor(root, { maxLength: 10, onChange });
    editor.element.innerHTML = '<p>Hola mundo bonito</p>';
    typed(editor.element, 'o');
    expect(root.querySelector('[data-mk-rte-counter]')!.textContent).toBe('17 / 10');
    expect(root.hasAttribute('data-mk-over')).toBe(true);
    expect(editor.element.getAttribute('aria-invalid')).toBe('true');
    expect(onChange).toHaveBeenLastCalledWith('<p>Hola mundo bonito</p>', 'Hola mundo bonito');
  });

  test('links: the editor opens under its button, a good address applies, a bad one shakes', () => {
    const root = host();
    const editor = createRichTextEditor(root, { value: '<p>Visita la web</p>' });
    const line = editor.element.querySelector('p')!;
    const range = document.createRange();
    range.setStart(line.firstChild!, 10);
    range.setEnd(line.firstChild!, 13);
    window.getSelection()!.removeAllRanges();
    window.getSelection()!.addRange(range);
    root.querySelector<HTMLButtonElement>('[data-command="link"]')!.click();
    const box = root.querySelector<HTMLElement>('[data-mk-rte-link]')!;
    expect(box.hidden).toBe(false);
    const input = box.querySelector('input')!;
    expect(document.activeElement).toBe(input);
    input.value = 'javascript:alert(1)';
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(box.hidden).toBe(false);
    expect(root.querySelector('[role="status"]')!.textContent).toBe('La dirección no es válida');
    input.value = 'melonmind.mx';
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(exec).toHaveBeenCalledWith('createLink', false, 'https://melonmind.mx');
    expect(box.hidden).toBe(true);
  });

  test('read only: no toolbar, nothing to edit; React value replaces the content', () => {
    const root = host();
    createRichTextEditor(root, { value: '<p>Fijo</p>', readOnly: true });
    expect(root.querySelector('[role="toolbar"]')).toBeNull();
    expect(root.querySelector<HTMLElement>('[data-mk-rte-content]')!.contentEditable).toBe('false');
    const view = render(<RichTextEditor value="<p>Uno</p>" />);
    view.rerender(<RichTextEditor value="<p>Dos</p>" />);
    expect(view.container.querySelector('[data-mk-rte-content]')!.innerHTML).toBe('<p>Dos</p>');
  });
});
