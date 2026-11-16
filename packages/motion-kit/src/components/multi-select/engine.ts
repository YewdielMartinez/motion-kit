import { registerMotion } from '../../core/gsap';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { createChips, type ChipItem } from '../../core/chips';
import { createListbox, filterOptions, type ListboxOption } from '../../core/listbox';
import { press, shake } from '../../motion/micro';

/*
 * Multi select: a combobox field holding the chosen options as chips and a
 * search input. Typing filters the options (letters in order, accents
 * ignored, the matches marked); the list opens out of the field and its active
 * option is a pill that glides (core/listbox.ts). Enter or a click toggles an
 * option (its check draws itself); chips pop in and fold away
 * (core/chips.ts). Backspace in an empty search arms the last chip (a ring),
 * then removes it; ← reaches the chips. `max` stops further choices (the
 * field shakes and the rest of the options turn off). An authored
 * <select multiple> gives the options and stays in sync, so forms post as
 * usual; otherwise `name` adds hidden inputs.
 */

export interface MultiSelectOption {
  value: string;
  label: string;
  group?: string;
  hint?: string;
  disabled?: boolean;
}

/**
 * Texts the field writes or announces. `{label}`, `{count}` and `{max}` are
 * replaced. Without them the Spanish defaults (with their plurals) are used.
 */
export interface MultiSelectLabels {
  /** The button that empties the field (default 'Quitar todo'). */
  clearAll?: string;
  /** A chip's remove button (default 'Quitar {label}'). */
  remove?: string;
  /** Announced when the field is emptied (default 'Selección vacía'). */
  cleared?: string;
  /** Shown when the search matches nothing (default 'Sin coincidencias'). */
  noResults?: string;
  /** Announced when `max` is reached (default 'Máximo {max} opciones'). */
  limit?: string;
  /** Announced when an option is added (default '{label} añadida. {count} seleccionadas.'). */
  added?: string;
  /** Announced when an option is removed (default '{label} quitada. {count} seleccionadas.'). */
  removed?: string;
  /** Search placeholder when `placeholder` is not given (default 'Buscar…'). */
  search?: string;
  /** Accessible name when `label` and an authored label are missing (default 'Selección'). */
  name?: string;
}

export type MultiSelectSize = 'sm' | 'md' | 'lg';
export type MultiSelectVariant = 'filled' | 'outlined';

export interface MultiSelectOptions {
  /** The options; without them, an authored <select multiple> gives them. */
  options?: MultiSelectOption[];
  value?: string[];
  /** Search placeholder (default 'Buscar…'). */
  placeholder?: string;
  /** Accessible name (default: the authored <label>, else 'Selección'). */
  label?: string;
  /** Hidden inputs name[] (when there is no authored select). */
  name?: string;
  /** At most this many choices. */
  max?: number;
  /** Close the list after each choice (default false). */
  closeOnSelect?: boolean;
  disabled?: boolean;
  /** Field height and type: 'sm' (36 px), 'md' (44 px, default) or 'lg' (52 px). */
  size?: MultiSelectSize;
  /** 'filled' (default, a tonal fill) or 'outlined' (no fill, a hairline). */
  variant?: MultiSelectVariant;
  /** Texts for another language (see MultiSelectLabels). */
  labels?: MultiSelectLabels;
  onChange?: (values: string[]) => void;
}

export interface MultiSelectInstance extends Instance {
  setValue(values: string[], notify?: boolean): void;
  setOptions(options: MultiSelectOption[]): void;
  /** Change the size in place. */
  setSize(size: MultiSelectSize): void;
  /** Change the variant in place. */
  setVariant(variant: MultiSelectVariant): void;
  /** Change the texts in place (chips, clear button, placeholder, announcements, empty list). */
  setLabels(labels: MultiSelectLabels): void;
  open(): void;
  close(): void;
  readonly value: string[];
}

const CHEVRON = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
const CLEAR = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg>';

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

const readSelect = (select: HTMLSelectElement): MultiSelectOption[] =>
  [...select.options].map((option) => ({
    value: option.value,
    label: option.label || option.textContent?.trim() || option.value,
    group: option.parentElement instanceof HTMLOptGroupElement ? option.parentElement.label : undefined,
    disabled: option.disabled,
  }));

export function createMultiSelect(root: HTMLElement | null, settings: MultiSelectOptions = {}): MultiSelectInstance {
  if (!root) return inert({ setValue() {}, setOptions() {}, setSize() {}, setVariant() {}, setLabels() {}, open() {}, close() {}, value: [] });
  registerMotion();
  const scope = createScope();
  const select = root.querySelector<HTMLSelectElement>('select[multiple]');
  let all: MultiSelectOption[] = settings.options ?? (select ? readSelect(select) : []);
  const max = Number.isFinite(settings.max) && settings.max! > 0 ? Math.floor(settings.max!) : Infinity;
  const known = (value: string) => all.some((option) => option.value === value);
  let value: string[] = (settings.value ?? (select ? [...select.selectedOptions].map((option) => option.value) : [])).filter(known).slice(0, max);
  let labels: MultiSelectLabels = { ...settings.labels };
  const authoredLabel = settings.label ?? root.querySelector('label')?.textContent?.trim() ?? select?.getAttribute('aria-label') ?? undefined;
  const nameText = () => authoredLabel ?? labels.name ?? 'Selección';
  const searchText = () => settings.placeholder ?? labels.search ?? 'Buscar…';
  const labelText = nameText();

  if (select) {
    // The native select keeps posting the value; it is synced and out of sight.
    const before = [...select.options].map((option) => option.selected);
    scope.attr(select, 'hidden', '');
    scope.attr(select, 'aria-hidden', 'true');
    scope.attr(select, 'tabindex', '-1');
    scope.add(() => [...select.options].forEach((option, i) => (option.selected = before[i] ?? false)));
  }

  const field = document.createElement('div');
  field.dataset.mkMsField = '';
  const chips = createChips({
    disabled: settings.disabled,
    removeLabel: (item) => fill(labels.remove ?? 'Quitar {label}', { label: item.label }),
    onRemove: (removed) => toggle(removed, false),
    onExit: () => input.focus(),
  });
  scope.add(() => chips.destroy());
  const input = document.createElement('input');
  input.type = 'text';
  input.dataset.mkMsInput = '';
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-label', labelText);
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.placeholder = searchText();
  input.disabled = Boolean(settings.disabled);
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.dataset.mkMsClear = '';
  clear.setAttribute('aria-label', labels.clearAll ?? 'Quitar todo');
  clear.innerHTML = CLEAR;
  clear.disabled = Boolean(settings.disabled);
  const chevron = document.createElement('span');
  chevron.dataset.mkMsChevron = '';
  chevron.innerHTML = CHEVRON;
  field.append(chips.element, input, clear, chevron);
  const status = document.createElement('span');
  status.className = 'mk-sr-only';
  status.setAttribute('role', 'status');
  const hiddenHost = document.createElement('span');
  hiddenHost.hidden = true;
  root.append(field, status, hiddenHost);
  scope.add(() => {
    field.remove();
    status.remove();
    hiddenHost.remove();
  });
  scope.attr(root, 'data-mk-open', null);
  scope.attr(root, 'data-mk-has-value', null);
  scope.attr(root, 'data-mk-ready', '');
  const setSize = (size: MultiSelectSize | undefined) => scope.attr(root, 'data-mk-size', size === 'sm' || size === 'lg' ? size : null);
  const setVariant = (variant: MultiSelectVariant | undefined) => scope.attr(root, 'data-mk-variant', variant === 'outlined' ? variant : null);
  setSize(settings.size);
  setVariant(settings.variant);

  // The listbox reads `emptyLabel` when it renders, so setLabels() can change it on this same object.
  const listboxOptions = {
    input,
    anchor: field,
    host: root,
    multiselectable: true,
    label: labelText,
    emptyLabel: labels.noResults,
    isSelected: (option: string) => value.includes(option),
    onPick: (option: ListboxOption) => toggle(option.value, !value.includes(option.value), true),
  };
  const listbox = createListbox(listboxOptions);
  scope.add(() => listbox.destroy());

  const labelOf = (option: string) => all.find((entry) => entry.value === option)?.label ?? option;
  const listed = (): ListboxOption[] => {
    const full = value.length >= max;
    return filterOptions(all, input.value).map((option) => ({ ...option, disabled: option.disabled || (full && !value.includes(option.value)) }));
  };

  const sync = (animate: boolean) => {
    chips.set(value.map((option): ChipItem => ({ value: option, label: labelOf(option) })), animate);
    root.toggleAttribute('data-mk-has-value', value.length > 0);
    input.placeholder = value.length ? '' : searchText();
    if (select) for (const option of select.options) option.selected = value.includes(option.value);
    else if (settings.name) {
      hiddenHost.replaceChildren(
        ...value.map((option) => {
          const hidden = document.createElement('input');
          hidden.type = 'hidden';
          hidden.name = `${settings.name}[]`;
          hidden.value = option;
          return hidden;
        }),
      );
    }
    if (listbox.isOpen) listbox.show(listed(), input.value);
  };

  const emit = () => {
    settings.onChange?.([...value]);
    root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { value: [...value] } }));
  };

  const toggle = (option: string, on: boolean, fromList = false) => {
    if (settings.disabled || on === value.includes(option)) return;
    if (on && value.length >= max) {
      shake(field);
      status.textContent = fill(labels.limit ?? `Máximo {max} ${plural(max, 'opción', 'opciones')}`, { max });
      return;
    }
    value = on ? [...value, option] : value.filter((entry) => entry !== option);
    chips.arm(null);
    sync(true);
    const said = on ? labels.added : labels.removed;
    status.textContent = fill(said ?? `{label} ${on ? 'añadida' : 'quitada'}. {count} ${plural(value.length, 'seleccionada', 'seleccionadas')}.`, { label: labelOf(option), count: value.length });
    if (fromList && input.value) {
      input.value = '';
      listbox.show(listed(), '');
    }
    if (fromList && settings.closeOnSelect) listbox.hide();
    emit();
  };

  const open = () => {
    if (settings.disabled || listbox.isOpen) return;
    root.setAttribute('data-mk-open', '');
    listbox.show(listed(), input.value);
  };
  const close = () => {
    root.removeAttribute('data-mk-open');
    listbox.hide();
  };

  scope.on(field, 'pointerdown', (event) => {
    const target = event.target as Element | null;
    if (target?.closest('[data-mk-chip-remove], [data-mk-ms-clear]')) return;
    if (target !== input) event.preventDefault();
    input.focus();
    if (listbox.isOpen && target?.closest('[data-mk-ms-chevron]')) close();
    else open();
  });
  scope.on(input, 'input', () => {
    chips.arm(null);
    open();
    listbox.show(listed(), input.value);
  });
  scope.on(input, 'keydown', (event) => {
    const key = event as KeyboardEvent;
    switch (key.key) {
      case 'ArrowDown':
        key.preventDefault();
        if (!listbox.isOpen) open();
        listbox.move(1);
        return;
      case 'ArrowUp':
        key.preventDefault();
        if (!listbox.isOpen) open();
        listbox.move(-1);
        return;
      case 'Home':
      case 'End':
        if (!listbox.isOpen || input.value) return;
        key.preventDefault();
        listbox.move(key.key === 'Home' ? 'first' : 'last');
        return;
      case 'Enter':
        if (listbox.isOpen && listbox.pick()) key.preventDefault();
        return;
      case 'Escape':
        if (listbox.isOpen) {
          key.preventDefault();
          close();
        } else if (input.value) input.value = '';
        return;
      case 'Backspace':
        if (input.value || !value.length) return;
        key.preventDefault();
        if (chips.armed) toggle(chips.armed, false);
        else chips.arm(value[value.length - 1]!);
        return;
      case 'ArrowLeft':
        if (input.selectionStart === 0 && input.selectionEnd === 0 && chips.focusLast()) {
          key.preventDefault();
          close();
        }
        return;
      case 'Tab':
        close();
        return;
    }
  });
  scope.on(input, 'blur', () => {
    chips.arm(null);
    // A click on an option keeps the focus (pointerdown is cancelled there); anything else closes.
    close();
  });
  scope.on(clear, 'click', () => {
    if (!value.length) return;
    press(clear);
    value = [];
    sync(true);
    status.textContent = labels.cleared ?? 'Selección vacía';
    input.focus();
    emit();
  });

  sync(false);

  return {
    setValue(next, notify = false) {
      if (scope.disposed) return;
      value = next.filter(known).slice(0, max);
      sync(true);
      if (notify) emit();
    },
    setOptions(next) {
      if (scope.disposed) return;
      all = [...next];
      value = value.filter(known);
      sync(false);
    },
    setSize(size) {
      if (!scope.disposed) setSize(size);
    },
    setVariant(variant) {
      if (!scope.disposed) setVariant(variant);
    },
    setLabels(next) {
      if (scope.disposed) return;
      labels = { ...next };
      const name = nameText();
      input.setAttribute('aria-label', name);
      root.querySelector('[role="listbox"]')?.setAttribute('aria-label', name);
      clear.setAttribute('aria-label', labels.clearAll ?? 'Quitar todo');
      listboxOptions.emptyLabel = labels.noResults;
      input.placeholder = value.length ? '' : searchText();
      for (const chip of chips.element.querySelectorAll<HTMLElement>('[data-mk-chip]')) {
        chip.querySelector('[data-mk-chip-remove]')?.setAttribute('aria-label', fill(labels.remove ?? 'Quitar {label}', { label: labelOf(chip.dataset.value ?? '') }));
      }
      if (listbox.isOpen) listbox.show(listed(), input.value);
    },
    open,
    close,
    get value() {
      return [...value];
    },
    destroy: () => scope.dispose(),
  };
}
