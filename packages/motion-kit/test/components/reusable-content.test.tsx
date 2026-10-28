import { afterEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { mount, cleanLoose } from '../helpers';
import { media } from '../setup';
import { createAttachment } from '../../src/components/attachment/engine';
import { Attachment } from '../../src/components/attachment/react';
import { createCodeBlock } from '../../src/components/code-block/engine';
import { CodeBlock } from '../../src/components/code-block/react';
import { createQuestionnaire } from '../../src/components/questionnaire/engine';
import { Questionnaire } from '../../src/components/questionnaire/react';

afterEach(() => { cleanup(); document.body.innerHTML = ''; vi.restoreAllMocks(); vi.unstubAllGlobals(); media.reduced = false; });

describe('attachment', () => {
  test('rejects wrong type, oversized and excess files while retaining accepted files', () => {
    const root = mount('<div></div>').firstElementChild as HTMLElement;
    const rejects: string[] = [];
    root.addEventListener('mk:reject', (e) => rejects.push((e as CustomEvent).detail.code));
    const attachment = createAttachment(root, { multiple: true, accept: '.txt,text/plain', maxSize: 5, maxFiles: 2 });
    attachment.addFiles([new File(['ok'], '<notes>.txt', { type: 'text/plain' }), new File(['bad'], 'x.png', { type: 'image/png' }), new File(['123456'], 'big.txt', { type: 'text/plain' })]);
    attachment.addFiles([new File(['yes'], 'two.txt', { type: 'text/plain' }), new File(['no'], 'three.txt', { type: 'text/plain' })]);
    expect(attachment.files.map((file) => file.name)).toEqual(['<notes>.txt', 'two.txt']);
    expect(rejects).toEqual(['type', 'size', 'count']);
    expect(root.querySelector('notes')).toBeNull();
    attachment.setProgress(attachment.files[0]!.id, 135, 'complete');
    expect(attachment.files[0]!.progress).toBe(100);
    expect(root.querySelector('progress')!.value).toBe(100);
    attachment.remove(attachment.files[0]!.id);
    expect(attachment.files.map((file) => file.name)).toEqual(['two.txt']);
    attachment.destroy(); expect(root.innerHTML).toBe('');
  });
  test('revokes previews and disables picker, drop and removal', () => {
    const revoked: string[] = [];
    vi.stubGlobal('URL', class extends URL { static createObjectURL() { return 'blob:preview'; } static revokeObjectURL(url: string) { revoked.push(url); } });
    const root = mount('<div></div>').firstElementChild as HTMLElement;
    const attachment = createAttachment(root, { multiple: true });
    attachment.addFiles([new File(['pic'], 'p.png', { type: 'image/png' })]);
    attachment.remove(attachment.files[0]!.id);
    expect(revoked).toEqual(['blob:preview']);
    attachment.addFiles([new File(['pic'], 'p.png', { type: 'image/png' })]); attachment.destroy();
    expect(revoked).toHaveLength(2);
    const disabled = createAttachment(root, { disabled: true, initialFiles: [{ id: 'seed', name: 'seed.txt', size: 1, type: 'text/plain' }] });
    expect(root.querySelector('input')!.disabled).toBe(true);
    expect(root.querySelector<HTMLButtonElement>('[data-mk-attachment-remove]')!.disabled).toBe(true);
    fireEvent.drop(root.querySelector('[data-mk-attachment-drop]')!, { dataTransfer: { files: [new File(['x'], 'drop.txt')] } });
    disabled.remove('seed'); expect(disabled.files.map((file) => file.name)).toEqual(['seed.txt']); disabled.destroy();
  });
  test('React preserves picked files when callback/options rerender', () => {
    const { container, rerender } = render(<Attachment multiple />);
    fireEvent.change(container.querySelector('input')!, { target: { files: [new File(['a'], 'kept.txt')] } });
    rerender(<Attachment multiple accept=".txt" onFiles={() => {}} />);
    expect(container.querySelector('[data-mk-attachment-list]')!.textContent).toContain('kept.txt');
  });
});

describe('code block', () => {
  test('renders literal text, copies exact whitespace and restores the original markup', async () => {
    const copied: string[] = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (value: string) => { copied.push(value); } } });
    const root = mount('<div><pre><code>original</code></pre><button data-mk-code-copy>Copy</button><output data-mk-code-status>Ready</output></div>').firstElementChild as HTMLElement;
    const before = root.innerHTML;
    const block = createCodeBlock(root, { code: '  <img src=x>\n\tend\n' });
    expect(root.querySelector('img')).toBeNull(); expect(await block.copy()).toBe(true);
    expect(copied).toEqual(['  <img src=x>\n\tend\n']);
    expect(root.querySelector('[data-mk-code-status]')!.textContent).toMatch(/copiad/i);
    block.destroy(); expect(root.innerHTML).toBe(before);
  });
  test('clipboard failure is recoverable and late completion after destroy is ignored', async () => {
    let finish: () => void = () => {};
    let fail = true;
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => fail ? Promise.reject(new Error('denied')) : new Promise<void>((resolve) => { finish = resolve; }) } });
    const root = mount('<div><pre><code>x</code></pre></div>').firstElementChild as HTMLElement;
    const before = root.innerHTML;
    const block = createCodeBlock(root);
    expect(await block.copy()).toBe(false);
    expect(root.querySelector('[role="status"]')!.textContent).toMatch(/copiar/i);
    fail = false; const pending = block.copy(); block.destroy(); finish();
    expect(await pending).toBe(false); expect(root.innerHTML).toBe(before);
  });
  test('React copies updated code props without resetting feedback on ordinary rerenders', async () => {
    const copied: string[] = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (value: string) => { copied.push(value); } } });
    const { container, rerender } = render(<CodeBlock code="before" />);
    rerender(<CodeBlock code={'<script>literal</script>\n'} title="Changed" />);
    await act(async () => { container.querySelector('button')!.click(); });
    expect(copied).toEqual(['<script>literal</script>\n']); expect(container.querySelector('script')).toBeNull();
  });
});

const questionMarkup = `<form><section data-mk-question><h2>Name</h2><input name="name" required><button type="button" data-mk-question-next>Next</button></section><section data-mk-question><h2>Topics</h2><label><input type="checkbox" name="topics" value="design" required>Design</label><label><input type="checkbox" name="topics" value="code" required>Code</label><button type="button" data-mk-question-prev>Back</button><button type="submit">Finish</button></section><output data-mk-question-error></output><div data-mk-question-complete hidden>Done</div></form>`;
describe('questionnaire', () => {
  test('validates required text and checkbox groups, focuses invalid input and completes once', async () => {
    media.reduced = true;
    const form = mount(questionMarkup).firstElementChild as HTMLFormElement;
    const before = form.innerHTML; const completed: unknown[] = [];
    const questionnaire = createQuestionnaire(form, { onComplete: (answers) => completed.push(answers) });
    expect(await questionnaire.next()).toBe(false); expect(document.activeElement).toBe(form.elements.namedItem('name'));
    (form.elements.namedItem('name') as HTMLInputElement).value = 'Ada';
    expect(await questionnaire.next()).toBe(true); expect(questionnaire.index).toBe(1);
    expect(await questionnaire.next()).toBe(false);
    const checks = form.querySelectorAll<HTMLInputElement>('[type="checkbox"]'); checks[1]!.checked = true;
    expect(await questionnaire.next()).toBe(true); expect(await questionnaire.next()).toBe(true);
    expect(completed).toEqual([{ name: 'Ada', topics: ['code'] }]);
    questionnaire.reset(); expect(questionnaire.index).toBe(0); expect(questionnaire.answers).toEqual({ name: '', topics: [] });
    expect(form.hasAttribute('data-mk-complete')).toBe(false);
    questionnaire.destroy(); expect(cleanLoose(form.innerHTML)).toBe(cleanLoose(before));
  });
  test('own buttons cannot skip validation, answers persist on back, native reset clears errors', async () => {
    media.reduced = true;
    const form = mount(questionMarkup).firstElementChild as HTMLFormElement;
    const questionnaire = createQuestionnaire(form);
    form.querySelector<HTMLButtonElement>('[data-mk-question-next]')!.click(); expect(questionnaire.index).toBe(0);
    const input = form.querySelector('input')!; input.value = 'Kept'; await questionnaire.next(); await questionnaire.prev();
    expect(input.value).toBe('Kept'); input.value = ''; await questionnaire.next();
    expect(input.getAttribute('aria-invalid')).toBe('true'); form.reset();
    expect(input.hasAttribute('aria-invalid')).toBe(false); expect(questionnaire.index).toBe(0); questionnaire.destroy();
  });
  test('React schema rerenders preserve native answers and updated completion callbacks', async () => {
    media.reduced = true;
    const questions = [{ id: 'name', label: 'Name', type: 'text' as const, required: true }, { id: 'choice', label: 'Choice', type: 'multiple' as const, required: true, options: ['One', 'Two'] }];
    const completed: unknown[] = [];
    const { container, rerender } = render(<Questionnaire questions={questions} />);
    fireEvent.input(container.querySelector('input')!, { target: { value: 'Ada' } });
    rerender(<Questionnaire questions={[...questions]} onComplete={(answers) => completed.push(answers)} />);
    expect(container.querySelector('input')!.value).toBe('Ada');
    await act(async () => { container.querySelector<HTMLButtonElement>('[data-mk-question-next]')!.click(); await new Promise((resolve) => setTimeout(resolve, 40)); });
    fireEvent.click(container.querySelectorAll<HTMLInputElement>('[type="checkbox"]')[0]!);
    fireEvent.submit(container.querySelector('form')!);
    expect(completed).toEqual([{ name: 'Ada', choice: ['One'] }]);
  });
});
