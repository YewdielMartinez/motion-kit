import { afterEach, describe, expect, test } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { media } from '../setup';
import { Popover } from '../../src/components/popover/react';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
});

describe('<Popover modal={false}>', () => {
  test('a field as trigger keeps the focus while the controlled popover opens and closes', () => {
    media.reduced = true;
    const view = (open: boolean) => (
      <Popover modal={false} open={open} label="Personas" trigger={<input aria-label="Comentario" />}>
        <button type="button">Ana</button>
      </Popover>
    );
    const { getByLabelText, rerender, container } = render(view(false));
    const input = getByLabelText('Comentario') as HTMLInputElement;
    input.focus();
    rerender(view(true));
    const panel = container.querySelector('dialog')!;
    expect(panel.getAttribute('popover')).toBe('manual');
    expect(document.activeElement).toBe(input);
    expect(input.getAttribute('aria-expanded')).toBe('true');
    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    });
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(input);
  });
});
