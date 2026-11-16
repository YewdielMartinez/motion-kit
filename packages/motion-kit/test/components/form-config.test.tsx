import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { createSelect } from '../../src/components/select/engine';
import { Select } from '../../src/components/select/react';
import { MkSelectElement, defineSelect } from '../../src/components/select/element';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
});

const css = (path: string) => readFileSync(resolve(__dirname, '../../src/components', path), 'utf8');
const OPTIONS = [
  { value: '', label: 'Elige…' },
  { value: 'a', label: 'Uno' },
  { value: 'b', label: 'Dos' },
];

describe('select configuration', () => {
  test('size and variant reach the root and change in place without losing the value', () => {
    const root = mount('<div class="mk-select"></div>').firstElementChild as HTMLElement;
    const select = createSelect(root, { options: OPTIONS, value: 'b', size: 'sm', variant: 'outlined' });
    expect(root.getAttribute('data-mk-size')).toBe('sm');
    expect(root.getAttribute('data-mk-variant')).toBe('outlined');
    select.setSize('lg');
    expect(root.getAttribute('data-mk-size')).toBe('lg');
    select.setSize('md');
    expect(root.hasAttribute('data-mk-size')).toBe(false);
    select.setVariant('filled');
    expect(root.hasAttribute('data-mk-variant')).toBe(false);
    expect(select.value).toBe('b');
    select.destroy();
    expect(root.hasAttribute('data-mk-size')).toBe(false);
  });

  test('labels replace the fixed texts and update live', () => {
    const root = mount('<div class="mk-select"></div>').firstElementChild as HTMLElement;
    const select = createSelect(root, { options: [{ value: 'a', label: 'One' }, { value: 'b', label: 'Two' }], value: 'a', label: 'Team', labels: { trigger: '{label} → {value}', menu: 'Options' } });
    const trigger = root.querySelector('[data-mk-select-trigger]')!;
    expect(trigger.getAttribute('aria-label')).toBe('Team → One');
    select.setLabels({ trigger: '{value} ({label})' });
    expect(trigger.getAttribute('aria-label')).toBe('One (Team)');
    // Without `label` the menu takes labels.menu.
    const bare = mount('<div class="mk-select"></div>').firstElementChild as HTMLElement;
    const other = createSelect(bare, { options: [{ value: '', label: '' }, { value: 'x', label: 'X' }], value: '', labels: { menu: 'Choices', placeholder: 'Pick one' } });
    expect(bare.querySelector('dialog')!.getAttribute('aria-label')).toBe('Choices');
    expect(bare.querySelector('[data-mk-select-value]')!.textContent).toBe('Pick one');
    other.setLabels({ menu: 'Elecciones', placeholder: 'Elige uno' });
    expect(bare.querySelector('dialog')!.getAttribute('aria-label')).toBe('Elecciones');
    expect(bare.querySelector('[data-mk-select-value]')!.textContent).toBe('Elige uno');
  });

  test('setOptions keeps the chosen value when it is still offered', () => {
    const root = mount('<div class="mk-select"></div>').firstElementChild as HTMLElement;
    const select = createSelect(root, { options: OPTIONS, value: 'b' });
    select.setOptions([{ value: 'x', label: 'X' }, { value: 'b', label: 'Dos' }]);
    expect(select.value).toBe('b');
    expect(root.querySelector('[data-mk-select-value]')!.textContent).toBe('Dos');
  });

  test('the element reads size, variant and labels and applies later changes in place', () => {
    defineSelect();
    const host = mount('<mk-select class="mk-select" size="sm" label="Equipo" labels=\'{"trigger":"{value}!"}\'><select><option value="a">Uno</option><option value="b" selected>Dos</option></select></mk-select>');
    const element = host.firstElementChild as MkSelectElement;
    const instance = element.instance;
    expect(element.getAttribute('data-mk-size')).toBe('sm');
    expect(element.querySelector('[data-mk-select-trigger]')!.getAttribute('aria-label')).toBe('Dos!');
    element.setAttribute('size', 'lg');
    element.setAttribute('variant', 'outlined');
    element.setAttribute('labels', '{"trigger":"{label}/{value}"}');
    expect(element.instance).toBe(instance);
    expect(element.getAttribute('data-mk-size')).toBe('lg');
    expect(element.getAttribute('data-mk-variant')).toBe('outlined');
    expect(element.querySelector('[data-mk-select-trigger]')!.getAttribute('aria-label')).toBe('Equipo/Dos');
    expect(element.value).toBe('b');
  });

  test('React: a new array with the same content does not rebuild; different content refills and keeps the value', () => {
    const view = render(<Select label="N" options={OPTIONS.map((o) => ({ ...o }))} value="a" size="sm" />);
    const trigger = view.container.querySelector('[data-mk-select-trigger]')!;
    expect(view.container.firstElementChild!.getAttribute('data-mk-size')).toBe('sm');
    view.rerender(<Select label="N" options={OPTIONS.map((o) => ({ ...o }))} value="a" size="lg" variant="outlined" />);
    expect(view.container.querySelector('[data-mk-select-trigger]')).toBe(trigger);
    expect(view.container.firstElementChild!.getAttribute('data-mk-size')).toBe('lg');
    expect(view.container.firstElementChild!.getAttribute('data-mk-variant')).toBe('outlined');
    view.rerender(<Select label="N" options={[...OPTIONS, { value: 'c', label: 'Tres' }]} value="a" size="lg" />);
    expect(view.container.querySelector('[data-mk-select-trigger]')).toBe(trigger);
    expect(view.container.querySelectorAll('[data-mk-item]').length).toBe(4);
    expect(view.container.querySelector('[data-mk-select-value]')!.textContent).toBe('Uno');
    view.rerender(<Select label="N" options={[...OPTIONS, { value: 'c', label: 'Tres' }]} value="a" labels={{ trigger: '{value}?' }} />);
    expect(trigger.getAttribute('aria-label')).toBe('Uno?');
  });

  test('the stylesheet exposes the documented variables with today\'s values as fallbacks', () => {
    const select = css('select/select.css');
    for (const [name, fallback] of [
      ['height', '2.5rem'],
      ['radius', '12px'],
      ['gap', '0.5rem'],
      ['bg', 'var(--mk-surface-3)'],
      ['color', 'var(--mk-text)'],
      ['font-size', '0.875rem'],
      ['placeholder', 'var(--mk-muted)'],
      ['chevron', 'var(--mk-muted)'],
      ['duration', '0.15s'],
      ['menu-bg', 'var(--mk-surface-1)'],
      ['menu-radius', '16px'],
      ['menu-min-width', '10rem'],
      ['item-height', '2.25rem'],
      ['item-radius', '8px'],
      ['item-hover', 'var(--mk-surface-2)'],
      ['item-selected-weight', '600'],
      ['group-color', 'var(--mk-muted)'],
    ] as const) {
      expect(select, name).toContain(`var(--mk-select-${name}, ${fallback})`);
    }
    expect(select).toMatch(/\[data-mk-size='sm'\] \[data-mk-select-trigger\]/);
    expect(select).toMatch(/\[data-mk-variant='outlined'\]/);
  });
});
