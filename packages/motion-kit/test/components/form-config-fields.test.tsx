import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { createMultiSelect } from '../../src/components/multi-select/engine';
import { MultiSelect } from '../../src/components/multi-select/react';
import { defineMultiSelect, type MkMultiSelectElement } from '../../src/components/multi-select/element';
import { createTagInput } from '../../src/components/tag-input/engine';
import { TagInput } from '../../src/components/tag-input/react';
import { defineTagInput, type MkTagInputElement } from '../../src/components/tag-input/element';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
});

const css = (path: string) => readFileSync(resolve(__dirname, '../../src/components', path), 'utf8');
const PEOPLE = [
  { value: 'ana', label: 'Ana' },
  { value: 'luis', label: 'Luis' },
];

// Chips and listbox rules are shared by both stylesheets: every documented variable keeps today's value as its fallback.
const SHARED: Array<[string, string]> = [
  ['chip-height', '1.75rem'],
  ['chip-radius', '8px'],
  ['chip-padding', '0 0.2rem 0 0.6rem'],
  ['chip-bg', 'var(--mk-accent-soft)'],
  ['chip-font-size', '0.8125rem'],
  ['chip-ring', 'var(--mk-accent)'],
  ['listbox-bg', 'var(--mk-surface-1)'],
  ['listbox-radius', '16px'],
  ['listbox-border', 'var(--mk-outline-soft)'],
  ['listbox-padding', '0.35rem'],
  ['listbox-max-height', 'min(18rem, 50vh)'],
  ['listbox-pill', 'var(--mk-accent-soft)'],
  ['listbox-pill-radius', '10px'],
  ['listbox-option-height', '2.5rem'],
  ['listbox-option-radius', '10px'],
  ['listbox-check', 'var(--mk-accent)'],
  ['listbox-check-color', 'var(--mk-on-accent)'],
  ['listbox-mark', 'var(--mk-accent)'],
  ['listbox-muted', 'var(--mk-muted)'],
];

describe('multi-select configuration', () => {
  test('size and variant reach the root and change in place', () => {
    const root = mount('<div class="mk-multi-select"></div>').firstElementChild as HTMLElement;
    const field = createMultiSelect(root, { options: PEOPLE, size: 'lg', variant: 'outlined' });
    expect(root.getAttribute('data-mk-size')).toBe('lg');
    expect(root.getAttribute('data-mk-variant')).toBe('outlined');
    field.setSize('sm');
    field.setVariant('filled');
    expect(root.getAttribute('data-mk-size')).toBe('sm');
    expect(root.hasAttribute('data-mk-variant')).toBe(false);
    field.setSize('md');
    expect(root.hasAttribute('data-mk-size')).toBe(false);
    field.destroy();
    expect(root.hasAttribute('data-mk-size')).toBe(false);
  });

  test('labels cover the placeholder and name, and setLabels rewrites chips, clear button and empty list', () => {
    const root = mount('<div class="mk-multi-select"></div>').firstElementChild as HTMLElement;
    const field = createMultiSelect(root, { options: PEOPLE, value: ['ana'], labels: { search: 'Find…', name: 'People', remove: 'Drop {label}', clearAll: 'Wipe' } });
    const input = root.querySelector<HTMLInputElement>('[data-mk-ms-input]')!;
    expect(input.getAttribute('aria-label')).toBe('People');
    expect(root.querySelector('[data-mk-chip-remove]')!.getAttribute('aria-label')).toBe('Drop Ana');
    expect(root.querySelector('[data-mk-ms-clear]')!.getAttribute('aria-label')).toBe('Wipe');
    field.setValue([]);
    expect(input.placeholder).toBe('Find…');
    field.setLabels({ search: 'Buscar gente…', name: 'Gente', remove: 'Quita {label}', clearAll: 'Vaciar', noResults: 'Nadie' });
    expect(input.placeholder).toBe('Buscar gente…');
    expect(input.getAttribute('aria-label')).toBe('Gente');
    expect(root.querySelector('[data-mk-ms-clear]')!.getAttribute('aria-label')).toBe('Vaciar');
    field.setValue(['luis']);
    expect(root.querySelector('[data-mk-chip-remove]')!.getAttribute('aria-label')).toBe('Quita Luis');
    field.setLabels({ remove: 'Quita ya {label}' });
    expect(root.querySelector('[data-mk-chip-remove]')!.getAttribute('aria-label')).toBe('Quita ya Luis');
    fireEvent.input(input, { target: { value: 'zzz' } });
    expect(root.querySelector('[data-mk-listbox-empty]')!.textContent).toBe('Sin coincidencias');
    field.setLabels({ noResults: 'Nadie' });
    fireEvent.input(input, { target: { value: 'zzzz' } });
    expect(root.querySelector('[data-mk-listbox-empty]')!.textContent).toBe('Nadie');
  });

  test('the element changes size, variant and labels without rebuilding', () => {
    defineMultiSelect();
    const element = mount('<mk-multi-select class="mk-multi-select" size="sm" options=\'[{"value":"a","label":"A"}]\' value="a"></mk-multi-select>').firstElementChild as MkMultiSelectElement;
    const instance = element.instance;
    expect(element.getAttribute('data-mk-size')).toBe('sm');
    element.setAttribute('size', 'lg');
    element.setAttribute('variant', 'outlined');
    element.setAttribute('labels', '{"clearAll":"Wipe"}');
    expect(element.instance).toBe(instance);
    expect(element.getAttribute('data-mk-size')).toBe('lg');
    expect(element.getAttribute('data-mk-variant')).toBe('outlined');
    expect(element.querySelector('[data-mk-ms-clear]')!.getAttribute('aria-label')).toBe('Wipe');
    expect(element.value).toEqual(['a']);
  });

  test('React updates size, variant and labels in place, with a new but equal labels object doing nothing', () => {
    const view = render(<MultiSelect options={PEOPLE} value={['ana']} size="sm" labels={{ clearAll: 'Wipe' }} />);
    const field = view.container.querySelector('[data-mk-ms-field]')!;
    view.rerender(<MultiSelect options={PEOPLE} value={['ana']} size="sm" labels={{ clearAll: 'Wipe' }} />);
    view.rerender(<MultiSelect options={PEOPLE} value={['ana']} size="lg" variant="outlined" labels={{ clearAll: 'Borrar' }} />);
    expect(view.container.querySelector('[data-mk-ms-field]')).toBe(field);
    expect(view.container.firstElementChild!.getAttribute('data-mk-size')).toBe('lg');
    expect(view.container.firstElementChild!.getAttribute('data-mk-variant')).toBe('outlined');
    expect(view.container.querySelector('[data-mk-ms-clear]')!.getAttribute('aria-label')).toBe('Borrar');
  });

  test('the stylesheet exposes the documented variables with today\'s values as fallbacks', () => {
    const text = css('multi-select/multi-select.css');
    for (const [name, fallback] of [
      ['min-height', '2.75rem'],
      ['radius', '12px'],
      ['gap', '0.35rem'],
      ['padding', '0.35rem 0.4rem 0.35rem 0.5rem'],
      ['bg', 'var(--mk-surface-3)'],
      ['color', 'var(--mk-text)'],
      ['placeholder', 'var(--mk-muted)'],
      ['icon', 'var(--mk-muted)'],
      ['icon-hover', 'var(--mk-text)'],
    ] as const) {
      expect(text, name).toContain(`var(--mk-multi-select-${name}, ${fallback})`);
    }
    for (const [name, fallback] of SHARED) expect(text, name).toContain(`var(--mk-${name}, ${fallback})`);
    expect(text).toMatch(/\[data-mk-size='sm'\] \[data-mk-ms-field\]/);
  });
});

describe('tag-input configuration', () => {
  test('size and variant reach the root and change in place', () => {
    const root = mount('<div class="mk-tag-input"></div>').firstElementChild as HTMLElement;
    const field = createTagInput(root, { size: 'sm', variant: 'outlined' });
    expect(root.getAttribute('data-mk-size')).toBe('sm');
    expect(root.getAttribute('data-mk-variant')).toBe('outlined');
    field.setSize('lg');
    field.setVariant('filled');
    expect(root.getAttribute('data-mk-size')).toBe('lg');
    expect(root.hasAttribute('data-mk-variant')).toBe(false);
    field.destroy();
    expect(root.hasAttribute('data-mk-size')).toBe(false);
  });

  test('labels replace every announced and shown text, and change live', () => {
    const root = mount('<div class="mk-tag-input"></div>').firstElementChild as HTMLElement;
    const field = createTagInput(root, { max: 2, restrict: true, suggestions: ['uno', 'dos'], labels: { placeholder: 'Add tag…', name: 'Tags', limit: 'At most {max}', notAllowed: '"{tag}" is unknown', duplicate: '{tag} exists', added: '{tag} added', removed: '{tag} removed', remove: 'Drop {label}' } });
    const input = root.querySelector<HTMLInputElement>('[data-mk-tag-input]')!;
    const status = root.querySelector('[role="status"]')!;
    const error = root.querySelector('[data-mk-tag-error]')!;
    expect(input.placeholder).toBe('Add tag…');
    expect(input.getAttribute('aria-label')).toBe('Tags');
    expect(field.add('zzz')).toBe(false);
    expect(error.textContent).toBe('"zzz" is unknown');
    expect(field.add('uno')).toBe(true);
    expect(status.textContent).toBe('uno added');
    expect(root.querySelector('[data-mk-chip-remove]')!.getAttribute('aria-label')).toBe('Drop uno');
    field.add('uno');
    expect(status.textContent).toBe('uno exists');
    field.add('dos');
    field.add('dos');
    field.remove('dos');
    expect(status.textContent).toBe('dos removed');
    field.add('dos');
    expect(field.add('tres')).toBe(false);
    expect(error.textContent).toBe('At most 2');
    field.setLabels({ placeholder: 'Añade…', remove: 'Quita {label}', limit: 'Solo {max}' });
    expect(root.querySelector('[data-mk-chip-remove]')!.getAttribute('aria-label')).toBe('Quita uno');
    field.remove('dos');
    expect(input.placeholder).toBe('Añade…');
    field.add('dos');
    field.add('x');
    expect(error.textContent).toBe('Solo 2');
  });

  test('the element changes size, variant and labels without rebuilding', () => {
    defineTagInput();
    const element = mount('<mk-tag-input class="mk-tag-input" value="a" size="lg"></mk-tag-input>').firstElementChild as MkTagInputElement;
    const instance = element.instance;
    expect(element.getAttribute('data-mk-size')).toBe('lg');
    element.setAttribute('size', 'sm');
    element.setAttribute('variant', 'outlined');
    element.setAttribute('labels', '{"remove":"Drop {label}"}');
    expect(element.instance).toBe(instance);
    expect(element.getAttribute('data-mk-size')).toBe('sm');
    expect(element.getAttribute('data-mk-variant')).toBe('outlined');
    expect(element.querySelector('[data-mk-chip-remove]')!.getAttribute('aria-label')).toBe('Drop a');
  });

  test('React updates size, variant and labels in place; equal content does not rebuild', () => {
    const view = render(<TagInput defaultValue={['a']} size="sm" labels={{ remove: 'Drop {label}' }} />);
    const field = view.container.querySelector('[data-mk-tag-field]')!;
    view.rerender(<TagInput defaultValue={['a']} size="sm" labels={{ remove: 'Drop {label}' }} />);
    view.rerender(<TagInput defaultValue={['a']} size="lg" variant="outlined" labels={{ remove: 'Quita {label}' }} />);
    expect(view.container.querySelector('[data-mk-tag-field]')).toBe(field);
    expect(view.container.firstElementChild!.getAttribute('data-mk-size')).toBe('lg');
    expect(view.container.firstElementChild!.getAttribute('data-mk-variant')).toBe('outlined');
    expect(view.container.querySelector('[data-mk-chip-remove]')!.getAttribute('aria-label')).toBe('Quita a');
  });

  test('the stylesheet exposes the documented variables with today\'s values as fallbacks', () => {
    const text = css('tag-input/tag-input.css');
    for (const [name, fallback] of [
      ['min-height', '2.75rem'],
      ['radius', '12px'],
      ['gap', '0.35rem'],
      ['padding', '0.35rem 0.5rem'],
      ['bg', 'var(--mk-surface-3)'],
      ['color', 'var(--mk-text)'],
      ['placeholder', 'var(--mk-muted)'],
      ['error', 'var(--mk-error, #c62828)'],
    ] as const) {
      expect(text, name).toContain(`var(--mk-tag-input-${name}, ${fallback})`);
    }
    for (const [name, fallback] of SHARED) expect(text, name).toContain(`var(--mk-${name}, ${fallback})`);
    expect(text).toMatch(/\[data-mk-size='sm'\] \[data-mk-tag-field\]/);
  });
});
