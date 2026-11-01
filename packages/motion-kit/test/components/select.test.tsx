import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { createSelect } from '../../src/components/select/engine';
import { Select } from '../../src/components/select/react';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
});

const authored = () =>
  mount(`<form><div class="mk-select"><select name="equipo"><option value="">Elige…</option><optgroup label="Producto"><option value="web">Web</option><option value="movil" selected>Móvil</option></optgroup><option value="datos" disabled>Datos</option></select></div></form>`)
    .querySelector<HTMLElement>('.mk-select')!;

describe('select', () => {
  test('enhances an authored <select>: a trigger with the chosen label, the select hidden but still in the form', () => {
    const root = authored();
    const native = root.querySelector('select')!;
    createSelect(root, { label: 'Equipo' });
    const trigger = root.querySelector<HTMLButtonElement>('button[data-mk-select-trigger]')!;
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-label')).toBe('Equipo: Móvil');
    expect(root.querySelector('[data-mk-select-value]')!.textContent).toBe('Móvil');
    expect(native.hidden).toBe(true);
    expect(new FormData(root.closest('form')!).get('equipo')).toBe('movil');
  });

  test('the menu lists the options (groups, disabled), marks the chosen one, and choosing syncs the select and fires change', () => {
    const root = authored();
    const native = root.querySelector('select')!;
    const heard = vi.fn();
    native.addEventListener('change', heard);
    const onChange = vi.fn();
    createSelect(root, { label: 'Equipo', onChange });
    root.querySelector<HTMLButtonElement>('[data-mk-select-trigger]')!.click();
    const menu = root.querySelector<HTMLDialogElement>('dialog[data-mk-select-menu]')!;
    expect(menu.open).toBe(true);
    expect([...menu.querySelectorAll('[data-mk-item]')].map((item) => item.textContent)).toEqual(['Elige…', 'Web', 'Móvil', 'Datos']);
    expect(menu.querySelector('[data-mk-select-group]')!.textContent).toBe('Producto');
    expect(menu.querySelector('[data-mk-value="movil"]')!.getAttribute('aria-checked')).toBe('true');
    expect(menu.querySelector('[data-mk-value="movil"]')!.getAttribute('role')).toBe('menuitemradio');
    expect(menu.querySelector('[data-mk-value="datos"]')!.getAttribute('aria-disabled')).toBe('true');
    menu.querySelector<HTMLButtonElement>('[data-mk-value="web"]')!.click();
    expect(native.value).toBe('web');
    expect(heard).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('web');
    expect(root.querySelector('[data-mk-select-value]')!.textContent).toBe('Web');
    expect(menu.open).toBe(false);
  });

  test('the empty value reads as a placeholder; the trigger follows changes made to the select', async () => {
    const root = authored();
    const native = root.querySelector('select')!;
    native.value = '';
    const select = createSelect(root);
    expect(root.hasAttribute('data-mk-placeholder')).toBe(true);
    native.replaceChildren(new Option('Mayor que', 'gt'), new Option('Menor que', 'lt'));
    native.value = 'lt';
    await Promise.resolve();
    expect(root.querySelector('[data-mk-select-value]')!.textContent).toBe('Menor que');
    select.setValue('gt', false);
    expect(native.value).toBe('gt');
    expect(select.value).toBe('gt');
  });

  test('without a select: options, a name for forms, typing a letter picks the next match', () => {
    const root = mount('<form><div class="mk-select"></div></form>').querySelector<HTMLElement>('.mk-select')!;
    const select = createSelect(root, { name: 'pais', options: [{ value: 'mx', label: 'México' }, { value: 'es', label: 'España' }, { value: 'ec', label: 'Ecuador' }], value: 'mx' });
    expect(new FormData(root.closest('form')!).get('pais')).toBe('mx');
    const trigger = root.querySelector<HTMLButtonElement>('[data-mk-select-trigger]')!;
    fireEvent.keyDown(trigger, { key: 'e' });
    expect(select.value).toBe('es');
    fireEvent.keyDown(trigger, { key: 'e' });
    expect(select.value).toBe('ec');
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(root.querySelector<HTMLDialogElement>('dialog[data-mk-select-menu]')!.open).toBe(true);
  });

  test('destroy restores the authored select; React follows a controlled value', () => {
    const root = authored();
    const before = root.outerHTML;
    createSelect(root).destroy();
    expect(root.outerHTML).toBe(before);
    const view = render(<Select options={[{ value: 'a', label: 'Uno' }, { value: 'b', label: 'Dos' }]} value="a" label="Número" />);
    view.rerender(<Select options={[{ value: 'a', label: 'Uno' }, { value: 'b', label: 'Dos' }]} value="b" label="Número" />);
    expect(view.container.querySelector('[data-mk-select-value]')!.textContent).toBe('Dos');
  });
});
