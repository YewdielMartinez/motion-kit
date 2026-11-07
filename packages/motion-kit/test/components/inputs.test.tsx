import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { createMultiSelect } from '../../src/components/multi-select/engine';
import { MultiSelect } from '../../src/components/multi-select/react';
import { createTagInput } from '../../src/components/tag-input/engine';
import { TagInput } from '../../src/components/tag-input/react';
import { createDateTimePicker } from '../../src/components/date-time-picker/engine';
import { DateTimePicker } from '../../src/components/date-time-picker/react';
import { createRangeCalendar } from '../../src/components/range-calendar/engine';
import { createFilterBuilder } from '../../src/components/filter-builder/engine';
import { FilterBuilder } from '../../src/components/filter-builder/react';
import type { FilterField } from '../../src/core/filter';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
});

const host = (html: string) => mount(html).firstElementChild as HTMLElement;
const chipsOf = (root: Element) => [...root.querySelectorAll('[data-mk-chip]')].map((chip) => chip.querySelector('[data-mk-chip-label]')!.textContent);
/** The combobox says whether its list is open (jsdom's popover API has no :popover-open). */
const expanded = (input: HTMLInputElement) => input.getAttribute('aria-expanded') === 'true';

const PEOPLE = [
  { value: 'ana', label: 'Ana Gómez', group: 'Diseño' },
  { value: 'luis', label: 'Luis Peña', group: 'Diseño' },
  { value: 'sofia', label: 'Sofía Ruiz', group: 'Código' },
  { value: 'tomas', label: 'Tomás Ibáñez', group: 'Código', disabled: true },
];

describe('multi select', () => {
  test('a combobox with chips; typing filters with marked letters; Enter toggles; hidden inputs', () => {
    const root = host('<div class="mk-multi-select"></div>');
    const onChange = vi.fn();
    const select = createMultiSelect(root, { options: PEOPLE, value: ['luis'], name: 'equipo', label: 'Equipo', onChange });
    const input = root.querySelector<HTMLInputElement>('[role="combobox"]')!;
    expect(input.getAttribute('aria-label')).toBe('Equipo');
    expect(chipsOf(root)).toEqual(['Luis Peña']);
    input.focus();
    input.value = 'sofi';
    fireEvent.input(input);
    const listbox = document.getElementById(input.getAttribute('aria-controls')!)!;
    expect(expanded(input)).toBe(true);
    expect(listbox.getAttribute('aria-multiselectable')).toBe('true');
    const options = [...listbox.querySelectorAll('[role="option"]')];
    expect(options.map((option) => option.textContent)).toEqual(['Sofía Ruiz']);
    expect(options[0]!.querySelector('mark')!.textContent).toBe('Sofí');
    expect(input.getAttribute('aria-activedescendant')).toBe(options[0]!.id);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(select.value).toEqual(['luis', 'sofia']);
    expect(onChange).toHaveBeenLastCalledWith(['luis', 'sofia']);
    expect(chipsOf(root)).toEqual(['Luis Peña', 'Sofía Ruiz']);
    expect([...root.querySelectorAll<HTMLInputElement>('input[type="hidden"][name="equipo[]"]')].map((hidden) => hidden.value)).toEqual(['luis', 'sofia']);
    expect(input.value).toBe('');
  });

  test('groups, disabled options, a check that marks the chosen; Backspace arms then removes', () => {
    const root = host('<div></div>');
    const select = createMultiSelect(root, { options: PEOPLE, value: ['ana', 'luis'] });
    const input = root.querySelector<HTMLInputElement>('input')!;
    input.focus();
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    const listbox = document.getElementById(input.getAttribute('aria-controls')!)!;
    expect([...listbox.querySelectorAll('[data-mk-listbox-group]')].map((group) => group.textContent)).toEqual(['Diseño', 'Código']);
    expect(listbox.querySelector('[data-value="ana"]')!.getAttribute('aria-selected')).toBe('true');
    expect(listbox.querySelector('[data-value="tomas"]')!.getAttribute('aria-disabled')).toBe('true');
    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(root.querySelector('[data-mk-chip][data-value="luis"]')!.hasAttribute('data-mk-armed')).toBe(true);
    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(select.value).toEqual(['ana']);
  });

  test('labels replace every fixed text (aria-labels, announcements, the empty list), in vanilla and React', () => {
    const labels = {
      clearAll: 'Clear all',
      remove: 'Remove {label}',
      cleared: 'Selection cleared',
      noResults: 'No matches',
      limit: 'At most {max}',
      added: '{label} added, {count} selected',
      removed: '{label} removed, {count} selected',
    };
    const root = host('<div></div>');
    const select = createMultiSelect(root, { options: PEOPLE, max: 2, labels });
    const status = root.querySelector('[role="status"]')!;
    const input = root.querySelector<HTMLInputElement>('input')!;
    expect(root.querySelector('[data-mk-ms-clear]')!.getAttribute('aria-label')).toBe('Clear all');
    input.focus();
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(status.textContent).toBe('Ana Gómez added, 1 selected');
    expect(root.querySelector('[data-mk-chip-remove]')!.getAttribute('aria-label')).toBe('Remove Ana Gómez');
    select.setValue(['ana', 'luis']);
    input.value = 'zzz';
    fireEvent.input(input);
    const listbox = document.getElementById(input.getAttribute('aria-controls')!)!;
    expect(listbox.querySelector('[data-mk-listbox-empty]')!.textContent).toBe('No matches');
    root.querySelector<HTMLButtonElement>('[data-mk-chip-remove]')!.click();
    expect(status.textContent).toBe('Ana Gómez removed, 1 selected');
    root.querySelector<HTMLButtonElement>('[data-mk-ms-clear]')!.click();
    expect(status.textContent).toBe('Selection cleared');

    const view = render(<MultiSelect options={PEOPLE} value={['ana']} labels={{ clearAll: 'Clear all', remove: 'Remove {label}' }} />);
    expect(view.container.querySelector('[data-mk-ms-clear]')!.getAttribute('aria-label')).toBe('Clear all');
    expect(view.container.querySelector('[data-mk-chip-remove]')!.getAttribute('aria-label')).toBe('Remove Ana Gómez');
  });

  test('without labels the Spanish texts stay', () => {
    const root = host('<div></div>');
    createMultiSelect(root, { options: PEOPLE, value: ['ana'] });
    expect(root.querySelector('[data-mk-ms-clear]')!.getAttribute('aria-label')).toBe('Quitar todo');
    expect(root.querySelector('[data-mk-chip-remove]')!.getAttribute('aria-label')).toBe('Quitar Ana Gómez');
  });

  test('max stops further choices; a chip button removes; clear empties; Escape closes', () => {
    const root = host('<div></div>');
    const select = createMultiSelect(root, { options: PEOPLE, max: 1 });
    const input = root.querySelector<HTMLInputElement>('input')!;
    input.focus();
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(select.value).toEqual(['ana']);
    const listbox = document.getElementById(input.getAttribute('aria-controls')!)!;
    expect(listbox.querySelector('[data-value="luis"]')!.getAttribute('aria-disabled')).toBe('true');
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Ana Gómez añadida. 1 seleccionada.');
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(expanded(input)).toBe(false);
    root.querySelector<HTMLButtonElement>('[data-mk-chip-remove]')!.click();
    expect(select.value).toEqual([]);
    select.setValue(['sofia', 'luis']);
    root.querySelector<HTMLButtonElement>('[data-mk-ms-clear]')!.click();
    expect(select.value).toEqual([]);
  });

  test('an authored <select multiple> gives the options and stays in sync; destroy restores', () => {
    const root = host('<div><label>Colores</label><select multiple name="c"><optgroup label="Cálidos"><option value="r">Rojo</option><option value="n" selected>Naranja</option></optgroup><option value="a">Azul</option></select></div>');
    const before = root.outerHTML;
    const select = createMultiSelect(root);
    expect(select.value).toEqual(['n']);
    expect(root.querySelector('input')!.getAttribute('aria-label')).toBe('Colores');
    select.setValue(['r', 'a']);
    expect([...root.querySelector('select')!.selectedOptions].map((option) => option.value)).toEqual(['r', 'a']);
    select.destroy();
    expect(root.outerHTML).toBe(before);
    expect([...root.querySelector('select')!.selectedOptions].map((option) => option.value)).toEqual(['n']);
  });

  test('React: controlled values', () => {
    const view = render(<MultiSelect options={PEOPLE} value={['ana']} />);
    view.rerender(<MultiSelect options={PEOPLE} value={['ana', 'sofia']} />);
    expect(chipsOf(view.container)).toEqual(['Ana Gómez', 'Sofía Ruiz']);
  });
});

describe('tag input', () => {
  test('Enter and comma add tags; duplicates ring the chip; Backspace arms then removes', () => {
    const root = host('<div class="mk-tag-input"></div>');
    const onChange = vi.fn();
    const tags = createTagInput(root, { value: ['diseño'], name: 'tags', onChange });
    const input = root.querySelector<HTMLInputElement>('input')!;
    input.focus();
    input.value = '  Muy   urgente ';
    fireEvent.keyDown(input, { key: 'Enter' });
    input.value = 'cliente';
    fireEvent.keyDown(input, { key: ',' });
    expect(tags.value).toEqual(['diseño', 'Muy urgente', 'cliente']);
    expect(onChange).toHaveBeenLastCalledWith(['diseño', 'Muy urgente', 'cliente']);
    input.value = 'DISEÑO';
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(tags.value).toHaveLength(3);
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Ya existe «diseño»');
    expect(root.querySelectorAll('input[type="hidden"][name="tags[]"]').length).toBe(3);
    input.value = '';
    fireEvent.keyDown(input, { key: 'Backspace' });
    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(tags.value).toEqual(['diseño', 'Muy urgente']);
  });

  test('pasting a list adds each; suggestions complete; restrict and validate refuse with a reason', () => {
    const root = host('<div></div>');
    const tags = createTagInput(root, { suggestions: ['Diseño', 'Código', 'Contenido'], restrict: true, validate: (tag) => (tag === 'Contenido' ? 'Contenido está en pausa' : null) });
    const input = root.querySelector<HTMLInputElement>('input')!;
    input.focus();
    const paste = new Event('paste', { bubbles: true, cancelable: true }) as Event & { clipboardData: { getData(): string } };
    Object.defineProperty(paste, 'clipboardData', { value: { getData: () => 'diseño, código' } });
    input.dispatchEvent(paste);
    expect(tags.value).toEqual(['Diseño', 'Código']);
    input.value = 'con';
    fireEvent.input(input);
    const listbox = document.getElementById(input.getAttribute('aria-controls')!)!;
    expect([...listbox.querySelectorAll('[role="option"]')].map((option) => option.textContent)).toEqual(['Contenido']);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(tags.value).toEqual(['Diseño', 'Código']);
    expect(root.querySelector('[data-mk-tag-error]')!.textContent).toBe('Contenido está en pausa');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    input.value = 'Marketing';
    fireEvent.input(input);
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(root.querySelector('[data-mk-tag-error]')!.textContent).toBe('«Marketing» no está en la lista');
  });

  test('max; arrows reach the chips and Delete removes the focused one; destroy restores', () => {
    const root = host('<div></div>');
    const before = root.outerHTML;
    const tags = createTagInput(root, { value: ['a', 'b'], max: 2 });
    const input = root.querySelector<HTMLInputElement>('input')!;
    input.focus();
    input.value = 'c';
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(root.querySelector('[data-mk-tag-error]')!.textContent).toBe('Máximo 2 etiquetas');
    input.value = '';
    input.setSelectionRange(0, 0);
    fireEvent.keyDown(input, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(root.querySelector('[data-mk-chip][data-value="b"]'));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    fireEvent.keyDown(document.activeElement!, { key: 'Delete' });
    expect(tags.value).toEqual(['b']);
    tags.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('React: controlled tags', () => {
    const view = render(<TagInput value={['uno']} />);
    view.rerender(<TagInput value={['uno', 'dos']} />);
    expect(chipsOf(view.container)).toEqual(['uno', 'dos']);
  });
});

describe('single-day calendar', () => {
  test("selection 'single' picks one day per click", () => {
    const root = host('<div class="mk-range-calendar"></div>');
    const onChange = vi.fn();
    const calendar = createRangeCalendar(root, { selection: 'single', month: '2026-11-01', locale: 'es', onChange });
    root.querySelector<HTMLButtonElement>('[data-mk-day="2026-11-12"]')!.click();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(calendar.value!.start.getDate()).toBe(12);
    expect(calendar.value!.end.getDate()).toBe(12);
    expect(root.querySelector('[data-mk-anchor]')).toBeNull();
    root.querySelector<HTMLButtonElement>('[data-mk-day="2026-11-20"]')!.click();
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(root.getAttribute('data-mk-selection')).toBe('single');
  });
});

describe('date-time picker', () => {
  const make = (options: Parameters<typeof createDateTimePicker>[1] = {}) => {
    const root = host('<div class="mk-date-time-picker"></div>');
    const picker = createDateTimePicker(root, { locale: 'es', today: '2026-11-10', ...options });
    return { root, picker };
  };

  test('one segmented field in the locale order; the hidden input posts YYYY-MM-DDTHH:MM', () => {
    const { root } = make({ value: '2026-11-23T09:30', name: 'cita' });
    const group = root.querySelector('[data-mk-segments]')!;
    expect(group.getAttribute('aria-label')).toBe('Fecha y hora');
    expect(group.textContent).toBe('23/11/2026, 09:30');
    expect(root.querySelector<HTMLInputElement>('input[name="cita"]')!.value).toBe('2026-11-23T09:30');
  });

  test('typing a full date and time reports it; out of range is explained', () => {
    const onChange = vi.fn();
    const { root, picker } = make({ min: '2026-11-01T08:00', onChange });
    root.querySelector<HTMLElement>('[data-mk-segment="day"]')!.focus();
    for (const key of '051120261745') fireEvent.keyDown(document.activeElement!, { key });
    expect([picker.value!.getHours(), picker.value!.getMinutes()]).toEqual([17, 45]);
    // Each keystroke that completes a valid date-time reports it (17:04, then 17:45), like a native input.
    const reported = onChange.mock.calls.length;
    expect((onChange.mock.lastCall![0] as Date).getMinutes()).toBe(45);
    root.querySelector<HTMLElement>('[data-mk-segment="month"]')!.focus();
    for (const key of '10') fireEvent.keyDown(document.activeElement!, { key });
    expect(root.querySelector('[data-mk-dt-error]')!.textContent).toBe('Fuera del rango permitido');
    expect(onChange).toHaveBeenCalledTimes(reported);
  });

  test('the panel: a day keeps the time, the time keeps the day; Listo closes and returns focus', () => {
    const onChange = vi.fn();
    const { root, picker } = make({ value: '2026-11-23T09:30', onChange });
    const button = root.querySelector<HTMLButtonElement>('[data-mk-dt-button]')!;
    button.focus();
    button.click();
    expect(picker.isOpen).toBe(true);
    const dialog = root.querySelector('dialog')!;
    expect(dialog.classList.contains('mk-dt-popover')).toBe(true);
    dialog.querySelector<HTMLButtonElement>('[data-mk-day="2026-11-25"]')!.click();
    expect(root.querySelector('[data-mk-segments]')!.textContent).toBe('25/11/2026, 09:30');
    const hour = dialog.querySelector<HTMLElement>('.mk-time-field [data-mk-segment="hour"]')!;
    hour.focus();
    fireEvent.keyDown(hour, { key: 'ArrowUp' });
    expect(picker.value!.getHours()).toBe(10);
    expect(picker.value!.getDate()).toBe(25);
    expect(onChange).toHaveBeenCalledTimes(2);
    dialog.querySelector<HTMLButtonElement>('[data-mk-dt-done]')!.click();
    expect(picker.isOpen).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  test('destroy restores; React follows the value', () => {
    const { root, picker } = make({ value: '2026-11-23T09:30' });
    picker.destroy();
    expect(root.outerHTML).toBe('<div class="mk-date-time-picker"></div>');
    const view = render(<DateTimePicker locale="es" value="2026-11-23T09:30" />);
    view.rerender(<DateTimePicker locale="es" value="2026-12-01T18:05" />);
    expect(view.container.querySelector('[data-mk-segments]')!.textContent).toBe('01/12/2026, 18:05');
  });
});

describe('filter builder', () => {
  const FIELDS: FilterField[] = [
    { key: 'estado', label: 'Estado', type: 'select', options: [{ value: 'activo', label: 'Activo' }, { value: 'pausado', label: 'Pausado' }] },
    { key: 'monto', label: 'Monto', type: 'number' },
    { key: 'nombre', label: 'Nombre' },
  ];
  const change = (element: HTMLElement, value: string) => {
    (element as HTMLInputElement).value = value;
    fireEvent.change(element);
  };

  test('add a condition, pick field, operator and value; the sentence follows; onChange has a copy', () => {
    const root = host('<div class="mk-filter-builder"></div>');
    const onChange = vi.fn();
    const builder = createFilterBuilder(root, { fields: FIELDS, onChange });
    expect(root.querySelector('[data-mk-fb-summary]')!.textContent).toBe('Sin filtros: se muestra todo.');
    root.querySelector<HTMLButtonElement>('[data-mk-fb-add-rule]')!.click();
    const row = root.querySelector<HTMLElement>('[data-mk-fb-rule]')!;
    // The field is the kit's select: its button takes the focus (the <select> stays hidden, in step).
    const fieldTrigger = row.querySelector('[data-mk-fb-field]')!.parentElement!.querySelector<HTMLButtonElement>('[data-mk-select-trigger]')!;
    expect(document.activeElement).toBe(fieldTrigger);
    expect(fieldTrigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(row.querySelectorAll('select:not([hidden])')).toHaveLength(0);
    change(row.querySelector<HTMLElement>('[data-mk-fb-field]')!, 'monto');
    change(row.querySelector<HTMLElement>('[data-mk-fb-operator]')!, 'between');
    const [from, to] = [...row.querySelectorAll<HTMLInputElement>('[data-mk-fb-value]')];
    from!.value = '100';
    fireEvent.input(from!);
    to!.value = '250,5';
    fireEvent.input(to!);
    expect(builder.summary).toBe('Monto entre 100 y 250.5');
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ combinator: 'and', rules: [expect.objectContaining({ field: 'monto', operator: 'between', value: [100, 250.5] })] }));
    from!.value = 'mucho';
    fireEvent.input(from!);
    expect(from!.getAttribute('aria-invalid')).toBe('true');
  });

  test('choosing from the menus: field, then a value of a select field', () => {
    const root = host('<div class="mk-filter-builder"></div>');
    const builder = createFilterBuilder(root, { fields: FIELDS });
    root.querySelector<HTMLButtonElement>('[data-mk-fb-add-rule]')!.click();
    const row = root.querySelector<HTMLElement>('[data-mk-fb-rule]')!;
    const pick = (selector: string, value: string) => {
      const box = row.querySelector(selector)!.parentElement!;
      box.querySelector<HTMLButtonElement>('[data-mk-select-trigger]')!.click();
      const menu = box.querySelector<HTMLDialogElement>('dialog[data-mk-select-menu]')!;
      expect(menu.open).toBe(true);
      menu.querySelector<HTMLButtonElement>(`[data-mk-value="${value}"]`)!.click();
    };
    pick('[data-mk-fb-field]', 'estado');
    expect(builder.value.rules[0]).toMatchObject({ field: 'estado' });
    pick('select[data-mk-fb-value]', 'pausado');
    expect(builder.summary).toBe('Estado es Pausado');
    builder.destroy();
    expect(root.querySelector('dialog')).toBeNull();
  });

  test('Y / O switch, connectors, nested groups up to maxDepth, removal', () => {
    const root = host('<div></div>');
    const builder = createFilterBuilder(root, {
      fields: FIELDS,
      value: { id: 'root', combinator: 'and', rules: [{ id: 'a', field: 'estado', operator: 'is', value: 'activo' }, { id: 'b', field: 'nombre', operator: 'contains', value: 'sur' }] },
    });
    expect([...root.querySelectorAll('[data-mk-fb-connector]')].map((link) => link.textContent)).toEqual(['y']);
    root.querySelector<HTMLButtonElement>('[data-combinator="or"]')!.click();
    expect(builder.value.combinator).toBe('or');
    expect(root.querySelector('[data-mk-fb-connector]')!.textContent).toBe('o');
    expect(builder.summary).toBe('Estado es Activo o Nombre contiene sur');
    root.querySelector<HTMLButtonElement>('[data-mk-fb-add-group]')!.click();
    const nested = root.querySelector<HTMLElement>('[data-mk-fb-group][data-depth="1"]')!;
    expect(nested.querySelector('[data-mk-fb-add-group]')).toBeNull();
    expect(builder.value.rules).toHaveLength(3);
    nested.querySelector<HTMLButtonElement>('[data-mk-fb-remove-group]')!.click();
    root.querySelector<HTMLButtonElement>('[data-mk-fb-rule][data-id="a"] [data-mk-fb-remove]')!.click();
    expect(builder.value.rules.map((node) => node.id)).toEqual(['b']);
    expect(root.querySelectorAll('[data-mk-fb-connector]').length).toBe(0);
  });

  test('destroy restores; React follows the value', () => {
    const root = host('<div></div>');
    createFilterBuilder(root, { fields: FIELDS }).destroy();
    expect(root.outerHTML).toBe('<div></div>');
    const value = { id: 'r', combinator: 'and' as const, rules: [{ id: 'x', field: 'nombre', operator: 'contains', value: 'ana' }] };
    const view = render(<FilterBuilder fields={FIELDS} value={value} />);
    view.rerender(<FilterBuilder fields={FIELDS} value={{ ...value, combinator: 'or' }} />);
    expect(view.container.querySelector('[data-combinator="or"]')!.getAttribute('aria-checked')).toBe('true');
  });
});

describe('composite pickers speak for themselves', () => {
  test("the panel's calendar and time field do not leak their mk:change", async () => {
    const { createDateRangePicker } = await import('../../src/components/date-range-picker/engine');
    // One day for the date-time picker, a two-click range for the range picker: one change each, the picker's own.
    for (const [create, days] of [
      [createDateTimePicker, ['2026-11-12']],
      [createDateRangePicker, ['2026-11-12', '2026-11-14']],
    ] as const) {
      const root = host('<div></div>');
      const heard: unknown[] = [];
      root.addEventListener('mk:change', (event) => heard.push((event as CustomEvent).detail));
      (create as (root: HTMLElement, options: object) => { open(): void })(root, { locale: 'es', today: '2026-11-10' }).open();
      const dialog = root.querySelector('dialog')!;
      for (const day of days) dialog.querySelector<HTMLButtonElement>(`[data-mk-day="${day}"]`)!.click();
      expect(heard.length, days.join()).toBe(1);
      expect(Object.keys(heard[0] as object), days.join()).toEqual(days.length === 1 ? ['value'] : ['start', 'end', 'length']);
    }
  });
});
