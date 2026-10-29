import { registerMotion } from '../../core/gsap';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { createChips } from '../../core/chips';
import { createListbox, filterOptions } from '../../core/listbox';
import { shake } from '../../motion/micro';

/*
 * Tag input: free tags as chips, with suggestions. Enter or a comma adds what
 * was typed (or the highlighted suggestion); pasting "a, b; c" adds each, one
 * after another. New chips pop in and removed ones fold away
 * (core/chips.ts); the suggestions open out of the field with a gliding
 * active pill and the typed letters marked (core/listbox.ts). A duplicate
 * rings the chip that already has it; a tag that `validate`, `restrict` or
 * `max` refuses shakes the field and says why under it (aria-invalid, the
 * message described by the input). Backspace in an empty input arms the last
 * chip, then removes it; ← reaches the chips.
 */

export interface TagInputOptions {
  value?: string[];
  /** Offered while typing (fuzzy, accents ignored). */
  suggestions?: string[];
  placeholder?: string;
  /** Accessible name (default: the authored <label>, else 'Etiquetas'). */
  label?: string;
  /** Hidden inputs name[] for forms. */
  name?: string;
  max?: number;
  /** Only tags from the suggestions. */
  restrict?: boolean;
  allowDuplicates?: boolean;
  /** Return a message to refuse a tag. */
  validate?: (tag: string, tags: string[]) => string | null | undefined | void;
  /** Clean a tag before adding it (default: trim and collapse spaces). */
  transform?: (tag: string) => string;
  disabled?: boolean;
  onChange?: (tags: string[]) => void;
}

export interface TagInputInstance extends Instance {
  setValue(tags: string[], notify?: boolean): void;
  /** Add a tag as if typed; false when refused. */
  add(tag: string): boolean;
  remove(tag: string): void;
  setSuggestions(suggestions: string[]): void;
  readonly value: string[];
}

const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const SEPARATORS = /[,;\n]+/;
let sequence = 0;

export function createTagInput(root: HTMLElement | null, settings: TagInputOptions = {}): TagInputInstance {
  if (!root) return inert({ setValue() {}, add: () => false, remove() {}, setSuggestions() {}, value: [] });
  registerMotion();
  const scope = createScope();
  const uid = `mk-tags-${++sequence}`;
  const max = Number.isFinite(settings.max) && settings.max! > 0 ? Math.floor(settings.max!) : Infinity;
  const clean = settings.transform ?? ((tag: string) => tag.replace(/\s+/g, ' ').trim());
  let suggestions = [...(settings.suggestions ?? [])];
  let tags: string[] = [];
  const labelText = settings.label ?? root.querySelector('label')?.textContent?.trim() ?? 'Etiquetas';

  const field = document.createElement('div');
  field.dataset.mkTagField = '';
  const chips = createChips({ disabled: settings.disabled, onRemove: (tag) => remove(tag, true), onExit: () => input.focus() });
  scope.add(() => chips.destroy());
  const input = document.createElement('input');
  input.type = 'text';
  input.dataset.mkTagInput = '';
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-label', labelText);
  input.setAttribute('aria-describedby', `${uid}-error`);
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.enterKeyHint = 'enter';
  input.disabled = Boolean(settings.disabled);
  field.append(chips.element, input);
  const error = document.createElement('p');
  error.id = `${uid}-error`;
  error.dataset.mkTagError = '';
  error.hidden = true;
  const status = document.createElement('span');
  status.className = 'mk-sr-only';
  status.setAttribute('role', 'status');
  const hiddenHost = document.createElement('span');
  hiddenHost.hidden = true;
  root.append(field, error, status, hiddenHost);
  scope.add(() => {
    field.remove();
    error.remove();
    status.remove();
    hiddenHost.remove();
  });
  scope.attr(root, 'data-mk-ready', '');

  const listbox = createListbox({
    input,
    anchor: field,
    host: root,
    label: 'Sugerencias',
    emptyLabel: 'Sin sugerencias',
    onPick: (option) => {
      if (add(option.value, true)) {
        input.value = '';
        listbox.hide();
      }
    },
  });
  scope.add(() => listbox.destroy());

  const placeholder = () => {
    input.placeholder = tags.length >= max ? '' : (settings.placeholder ?? 'Añadir etiqueta…');
  };
  const showError = (message: string | null) => {
    error.textContent = message ?? '';
    error.hidden = !message;
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  };
  const sync = (animate: boolean) => {
    chips.set(tags.map((tag) => ({ value: tag, label: tag })), animate);
    placeholder();
    if (settings.name) {
      hiddenHost.replaceChildren(
        ...tags.map((tag) => {
          const hidden = document.createElement('input');
          hidden.type = 'hidden';
          hidden.name = `${settings.name}[]`;
          hidden.value = tag;
          return hidden;
        }),
      );
    }
  };
  const emit = () => {
    settings.onChange?.([...tags]);
    root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { value: [...tags] } }));
  };

  /** The suggestions not chosen yet that match the typed text (all of them for an empty query). */
  const available = (query: string) => {
    const chosen = new Set(tags.map(fold));
    return filterOptions(
      suggestions.filter((tag) => !chosen.has(fold(tag))).map((tag) => ({ value: tag, label: tag })),
      query,
    ).slice(0, 50);
  };
  /** While typing: matching suggestions, or none (a new tag needs no empty list). */
  const offer = () => {
    const query = input.value;
    const matches = query.trim() && suggestions.length ? available(query) : [];
    if (!matches.length) return listbox.hide();
    listbox.show(matches, query);
  };

  /** Add one tag; false (and why, shaken) when refused. */
  const add = (raw: string, animate: boolean, notify = true) => {
    const tag = clean(raw);
    if (!tag || settings.disabled) return false;
    const refuse = (message: string) => {
      showError(message);
      shake(field);
      return false;
    };
    const twin = tags.find((existing) => fold(existing) === fold(tag));
    if (twin && !settings.allowDuplicates) {
      chips.flash(twin);
      status.textContent = `Ya existe «${twin}»`;
      return false;
    }
    if (tags.length >= max) return refuse(`Máximo ${max} ${max === 1 ? 'etiqueta' : 'etiquetas'}`);
    const known = suggestions.find((suggestion) => fold(suggestion) === fold(tag));
    if (settings.restrict && !known) return refuse(`«${tag}» no está en la lista`);
    const message = settings.validate?.(known ?? tag, [...tags]);
    if (message) return refuse(message);
    tags = [...tags, known ?? tag];
    showError(null);
    chips.arm(null);
    sync(animate);
    status.textContent = `${known ?? tag} añadida`;
    if (notify) emit();
    return true;
  };

  const remove = (tag: string, notify: boolean) => {
    if (!tags.includes(tag) || settings.disabled) return;
    tags = tags.filter((existing) => existing !== tag);
    chips.arm(null);
    sync(true);
    status.textContent = `${tag} quitada`;
    if (notify) emit();
  };

  const commit = () => {
    if (!input.value.trim()) return false;
    if (add(input.value, true)) {
      input.value = '';
      listbox.hide();
      return true;
    }
    return false;
  };

  scope.on(field, 'pointerdown', (event) => {
    const target = event.target as Element | null;
    if (target?.closest('[data-mk-chip-remove]')) return;
    if (target !== input) event.preventDefault();
    input.focus();
  });
  scope.on(input, 'input', () => {
    showError(null);
    chips.arm(null);
    // A typed separator (mobile keyboards have no key events for it) commits what came before.
    if (SEPARATORS.test(input.value)) {
      const parts = input.value.split(SEPARATORS);
      const rest = parts.pop() ?? '';
      for (const part of parts) add(part, true);
      input.value = rest;
    }
    offer();
  });
  scope.on(input, 'paste', (event) => {
    const text = (event as ClipboardEvent).clipboardData?.getData('text') ?? '';
    if (!SEPARATORS.test(text)) return;
    event.preventDefault();
    const parts = text.split(SEPARATORS).map(clean).filter(Boolean);
    let added = 0;
    for (const part of parts) if (add(part, true, false)) added++;
    if (added) emit();
  });
  scope.on(input, 'keydown', (event) => {
    const key = event as KeyboardEvent;
    switch (key.key) {
      case 'Enter':
        if (listbox.isOpen && listbox.active) {
          key.preventDefault();
          listbox.pick();
        } else if (input.value.trim()) {
          key.preventDefault();
          commit();
        }
        return;
      case ',':
      case ';':
        key.preventDefault();
        commit();
        return;
      case 'ArrowDown':
      case 'ArrowUp':
        if (!suggestions.length) return;
        key.preventDefault();
        if (!listbox.isOpen) listbox.show(available(input.value), input.value);
        listbox.move(key.key === 'ArrowDown' ? 1 : -1);
        return;
      case 'Escape':
        if (listbox.isOpen) {
          key.preventDefault();
          listbox.hide();
        }
        return;
      case 'Backspace':
        if (input.value || !tags.length) return;
        key.preventDefault();
        if (chips.armed) remove(chips.armed, true);
        else chips.arm(tags[tags.length - 1]!);
        return;
      case 'ArrowLeft':
        if (input.selectionStart === 0 && input.selectionEnd === 0 && chips.focusLast()) {
          key.preventDefault();
          listbox.hide();
        }
        return;
      case 'Tab':
        listbox.hide();
        return;
    }
  });
  scope.on(input, 'blur', () => {
    chips.arm(null);
    listbox.hide();
  });

  for (const tag of settings.value ?? []) add(tag, false, false);
  sync(false);

  return {
    setValue(next, notify = false) {
      if (scope.disposed) return;
      tags = [];
      for (const tag of next) {
        const cleaned = clean(tag);
        if (cleaned && (settings.allowDuplicates || !tags.some((existing) => fold(existing) === fold(cleaned)))) tags.push(cleaned);
      }
      tags = tags.slice(0, max);
      showError(null);
      sync(true);
      if (notify) emit();
    },
    add: (tag) => add(tag, true),
    remove: (tag) => remove(tag, true),
    setSuggestions(next) {
      suggestions = [...next];
      if (listbox.isOpen) offer();
    },
    get value() {
      return [...tags];
    },
    destroy: () => scope.dispose(),
  };
}
