import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { press } from '../../motion/micro';
import { createMenu } from '../menu/engine';
import { createScrollArea } from '../scroll-area/engine';

/*
 * Select: one choice from a list, opened as the kit's menu (it grows out of its
 * button and its items flow in) instead of the system's list, so it looks and
 * moves like every other menu. It enhances an authored <select> (hidden, kept in
 * step: forms post it and its `change` listeners keep working) or builds one from
 * `options`. The chosen label slides in out of a blur, the chevron turns, typing
 * a letter on the closed button picks the next option that starts with it, and
 * ↓ ↑ Enter Space open the menu. A long list scrolls under the kit's scroll-area
 * bar (no system bar on the menu's rounded edge) with its edges fading out.
 * Changes made to the select's options (by the app) show up on their own.
 */

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  /** A heading the option sits under (an <optgroup>). */
  group?: string;
}

/**
 * Texts the select writes or announces. `{label}` and `{value}` are replaced.
 * Without them the Spanish defaults are used.
 */
export interface SelectLabels {
  /** Accessible name of the menu when `label` is not given (default 'Opciones'). */
  menu?: string;
  /** Text while nothing is chosen, when `placeholder` and an empty option give none (default 'Elige…'). */
  placeholder?: string;
  /** What the button reads when it has a `label` (default '{label}: {value}'). */
  trigger?: string;
}

export type SelectSize = 'sm' | 'md' | 'lg';
export type SelectVariant = 'filled' | 'outlined';

export interface SelectOptions {
  /** The choices; without them, the authored <select> gives them. */
  options?: SelectOption[];
  value?: string;
  /** Form name of the select it builds (an authored one keeps its own). */
  name?: string;
  /** Accessible name; the button reads "<label>: <chosen>". */
  label?: string;
  /** Text while nothing is chosen (default: the empty option's text, else 'Elige…'). */
  placeholder?: string;
  disabled?: boolean;
  /** Button height and type: 'sm' (32 px), 'md' (40 px, default) or 'lg' (48 px). */
  size?: SelectSize;
  /** 'filled' (default, a tonal fill) or 'outlined' (no fill, a hairline). */
  variant?: SelectVariant;
  /** Texts for another language (see SelectLabels). */
  labels?: SelectLabels;
  onChange?: (value: string) => void;
}

export interface SelectInstance extends Instance {
  setValue(value: string, notify?: boolean): void;
  setOptions(options: SelectOption[]): void;
  /** Change the size in place. */
  setSize(size: SelectSize): void;
  /** Change the variant in place. */
  setVariant(variant: SelectVariant): void;
  /** Change the texts in place. */
  setLabels(labels: SelectLabels): void;
  /** Read the select's options again (changes to them are also noticed on their own). */
  refresh(): void;
  open(): void;
  close(): void;
  readonly value: string;
}

const CHEVRON = '<svg aria-hidden="true" data-mk-select-chevron width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10l5 5 5-5"/></svg>';
const CHECK = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase();

/** Fill a select with options (groups become <optgroup>s, in order of first appearance). */
function fillSelect(select: HTMLSelectElement, list: SelectOption[]) {
  const groups = new Map<string, HTMLOptGroupElement>();
  const nodes: Array<HTMLOptionElement | HTMLOptGroupElement> = [];
  for (const choice of list) {
    const option = new Option(choice.label, choice.value);
    option.disabled = Boolean(choice.disabled);
    if (!choice.group) {
      nodes.push(option);
      continue;
    }
    let group = groups.get(choice.group);
    if (!group) {
      group = document.createElement('optgroup');
      group.label = choice.group;
      groups.set(choice.group, group);
      nodes.push(group);
    }
    group.append(option);
  }
  select.replaceChildren(...nodes);
}

export function createSelect(root: HTMLElement | null, options: SelectOptions = {}): SelectInstance {
  if (!root) return inert({ setValue() {}, setOptions() {}, setSize() {}, setVariant() {}, setLabels() {}, refresh() {}, open() {}, close() {}, value: '' });
  registerMotion();
  const scope = createScope();
  const made: Element[] = [];
  scope.add(() => made.forEach((element) => element.remove()));

  let native = root.querySelector<HTMLSelectElement>('select:not([multiple])');
  if (!native) {
    native = document.createElement('select');
    if (options.name) native.name = options.name;
    root.append(native);
    made.push(native);
  } else {
    // An authored select gets its own options and value back.
    const select = native;
    const children = [...select.childNodes];
    const value = select.value;
    scope.add(() => {
      if (select.childNodes.length !== children.length || children.some((node, i) => select.childNodes[i] !== node)) select.replaceChildren(...children);
      select.value = value;
    });
  }
  const select = native;
  if (options.options) fillSelect(select, options.options);
  if (options.value !== undefined) select.value = options.value;
  scope.attr(select, 'hidden', '');
  scope.attr(select, 'tabindex', '-1');
  scope.attr(select, 'aria-hidden', 'true');

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.dataset.mkSelectTrigger = '';
  trigger.setAttribute('aria-haspopup', 'menu');
  trigger.setAttribute('aria-expanded', 'false');
  const valueText = document.createElement('span');
  valueText.dataset.mkSelectValue = '';
  trigger.append(valueText);
  trigger.insertAdjacentHTML('beforeend', CHEVRON);
  select.after(trigger);
  made.push(trigger);

  const dialog = document.createElement('dialog');
  dialog.className = 'mk-dialog mk-menu mk-select-menu';
  dialog.dataset.mkSelectMenu = '';
  let texts: SelectLabels = { ...options.labels };
  const menuName = () => options.label ?? texts.menu ?? 'Opciones';
  dialog.setAttribute('aria-label', menuName());
  // The items scroll inside a list, so the bar rides over the menu instead of cutting its rounded edge.
  const list = document.createElement('div');
  list.dataset.mkSelectList = '';
  dialog.append(list);
  root.append(dialog);
  made.push(dialog);
  scope.attr(root, 'data-mk-ready', '');
  const setSize = (size: SelectSize | undefined) => scope.attr(root, 'data-mk-size', size === 'sm' || size === 'lg' ? size : null);
  const setVariant = (variant: SelectVariant | undefined) => scope.attr(root, 'data-mk-variant', variant === 'outlined' ? variant : null);
  setSize(options.size);
  setVariant(options.variant);

  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  scope.add(() => {
    for (const effect of effects) effect.kill();
    effects.clear();
  });

  const choices = () => [...select.options];
  const buildItems = () => {
    const nodes: HTMLElement[] = [];
    const item = (option: HTMLOptionElement) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.mkItem = '';
      button.dataset.mkValue = option.value;
      const text = document.createElement('span');
      text.textContent = option.text;
      button.append(text);
      button.insertAdjacentHTML('beforeend', CHECK);
      if (option.disabled) button.setAttribute('aria-disabled', 'true');
      return button;
    };
    for (const child of select.children) {
      if (child instanceof HTMLOptGroupElement) {
        const heading = document.createElement('p');
        heading.dataset.mkSelectGroup = '';
        heading.setAttribute('aria-hidden', 'true');
        heading.textContent = child.label;
        nodes.push(heading, ...[...child.children].filter((node): node is HTMLOptionElement => node instanceof HTMLOptionElement).map(item));
      } else if (child instanceof HTMLOptionElement) nodes.push(item(child));
    }
    list.replaceChildren(...nodes);
  };

  const placeholderText = () => options.placeholder ?? (choices().find((option) => option.value === '')?.text || (texts.placeholder ?? 'Elige…'));
  /** The items are a choice: the menu marks them plain menuitems when it opens. */
  const markItems = () => {
    for (const item of dialog.querySelectorAll<HTMLElement>('[data-mk-item]')) {
      item.setAttribute('role', 'menuitemradio');
      item.setAttribute('aria-checked', String(item.dataset.mkValue === select.value));
    }
  };
  const paint = () => {
    const chosen = select.selectedOptions[0];
    const empty = !chosen || chosen.value === '';
    valueText.textContent = empty ? placeholderText() : chosen.text;
    root.toggleAttribute('data-mk-placeholder', empty);
    if (options.label) trigger.setAttribute('aria-label', (texts.trigger ?? '{label}: {value}').replace(/\{(label|value)\}/g, (_, key: string) => (key === 'label' ? options.label! : valueText.textContent ?? '')));
    trigger.disabled = Boolean(options.disabled) || select.disabled;
    markItems();
  };
  scope.add(() => root.removeAttribute('data-mk-placeholder'));

  const choose = (value: string, notify: boolean) => {
    if (value === select.value) return;
    const before = choices().findIndex((option) => option.value === select.value);
    select.value = value;
    if (select.value !== value) return;
    const after = choices().findIndex((option) => option.value === value);
    paint();
    if (!reduced()) {
      gsap.killTweensOf(valueText);
      keep(gsap.fromTo(valueText, { y: after >= before ? 6 : -6, opacity: 0, filter: 'blur(4px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.28, ease: EASE.pop, clearProps: 'transform,opacity,filter' }));
    }
    if (!notify) return;
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
    options.onChange?.(value);
    root.dispatchEvent(new CustomEvent('mk:change', { bubbles: true, detail: { value } }));
  };

  // The menu's children must be its items: the bar stays out of assistive tech (the list scrolls with the keys).
  const area = createScrollArea(dialog, { viewport: list, axis: 'y', focusable: false, decorative: true });
  const menu = createMenu(dialog, {
    triggers: false,
    onOpen: () => {
      markItems();
      area.refresh();
    },
    onClose: () => trigger.setAttribute('aria-expanded', 'false'),
    onSelect: (value) => choose(value, true),
  });
  scope.add(() => menu.destroy());
  scope.add(() => area.destroy());
  // The menu's own selection stays inside: listeners on the select hear its change.
  scope.on(dialog, 'mk:select', (event) => event.stopPropagation());

  const open = () => {
    if (trigger.disabled || menu.isOpen) return;
    trigger.setAttribute('aria-expanded', 'true');
    dialog.style.setProperty('--mk-select-width', `${trigger.offsetWidth}px`);
    menu.open(trigger);
  };
  scope.on(trigger, 'click', () => {
    if (!reduced()) keep(press(trigger));
    open();
  });
  scope.on(trigger, 'keydown', (event) => {
    const key = event as KeyboardEvent;
    if (key.ctrlKey || key.metaKey || key.altKey) return;
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key.key)) {
      key.preventDefault();
      open();
    } else if (key.key.length === 1 && key.key.trim()) {
      // Type to pick: the next option (after the chosen one) whose label starts with the letter.
      const letter = fold(key.key);
      const list = choices();
      const from = list.findIndex((option) => option.value === select.value);
      for (let step = 1; step <= list.length; step++) {
        const option = list[(from + step) % list.length]!;
        if (!option.disabled && option.value !== '' && fold(option.text).startsWith(letter)) {
          choose(option.value, true);
          break;
        }
      }
    }
  });

  const refresh = () => {
    buildItems();
    paint();
  };
  // The app may change the select's options (or its disabled state) itself.
  if (typeof MutationObserver === 'function') scope.observe(new MutationObserver(() => !scope.disposed && refresh())).observe(select, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'label'] });
  refresh();

  return {
    setValue: (value, notify = true) => choose(value, notify),
    setOptions(next) {
      if (scope.disposed) return;
      // The chosen value stays when it is still offered.
      const kept = select.value;
      fillSelect(select, next);
      if (next.some((option) => option.value === kept)) select.value = kept;
      refresh();
    },
    setSize(size) {
      if (!scope.disposed) setSize(size);
    },
    setVariant(variant) {
      if (!scope.disposed) setVariant(variant);
    },
    setLabels(next) {
      if (scope.disposed) return;
      texts = { ...next };
      dialog.setAttribute('aria-label', menuName());
      paint();
    },
    refresh,
    open,
    close: () => menu.close(),
    get value() {
      return select.value;
    },
    destroy: () => scope.dispose(),
  };
}
