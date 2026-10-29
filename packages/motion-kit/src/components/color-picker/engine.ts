import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { formatColor, sameColor, toHex, toHsva, type ColorFormat, type Hsva } from '../../core/color';
import { press, ringPulse, rollDigits } from '../../motion/micro';
import { flowInMenu } from '../../motion/entrances';
import { createDialog } from '../dialog/engine';
import { createColorArea } from '../color-area/engine';
import { createColorSlider } from '../color-slider/engine';
import { createColorField } from '../color-field/engine';

/*
 * Color picker: a swatch button that grows into a panel (an anchored dialog,
 * motion/morph.ts container transform; like a menu's options, its sections
 * flow in while the surface grows) holding a color-area, a hue slider, an
 * alpha slider (alpha: true), a color-field, preset swatches and an eyedropper
 * where the browser has one. `inline` puts the panel in place, without button.
 * One source of truth: whichever control changes, the others glide to the new
 * colour (setColor(…, false)); the trigger swatch follows live and its hex
 * label rolls on commit. Presets press, pop and mark themselves (aria-pressed).
 * The children's mk:input / mk:change stop at the panel: listeners on the
 * picker hear only the picker's own.
 */

export const DEFAULT_SWATCHES = ['#111111', '#6b7280', '#ef4444', '#f59e0b', '#22c55e', '#14b8a6', '#3b82f6', '#a855f7'];

export interface ColorPickerOptions {
  value?: string | Hsva;
  alpha?: boolean;
  format?: ColorFormat;
  swatches?: string[];
  /** Accessible name; the trigger reads "<label>: <hex>". */
  label?: string;
  name?: string;
  disabled?: boolean;
  /** The panel in place, without a button or popover. */
  inline?: boolean;
  /** Eyedropper button where the browser has the EyeDropper API (default true). */
  eyedropper?: boolean;
  onInput?: (value: string, color: Hsva) => void;
  onChange?: (value: string, color: Hsva) => void;
}

export interface ColorPickerInstance extends Instance {
  open(): void;
  close(): void;
  setColor(color: string | Hsva, notify?: boolean): void;
  readonly value: string;
  readonly color: Hsva;
  readonly isOpen: boolean;
}

const PIPETTE =
  '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4.5l5 5"/><path d="M17 2.5a2.1 2.1 0 0 1 3 3l-3 3-3-3z"/><path d="M14 6.5l-9.3 9.3a2 2 0 0 0-.5.9L3.5 20.5l3.8-.7a2 2 0 0 0 .9-.5L17.5 10"/></svg>';

interface EyeDropperLike {
  open(): Promise<{ sRGBHex: string }>;
}

const div = (attribute: string, className?: string) => {
  const element = document.createElement('div');
  element.setAttribute(attribute, '');
  if (className) element.className = className;
  return element;
};

export function createColorPicker(root: HTMLElement | null, options: ColorPickerOptions = {}): ColorPickerInstance {
  if (!root) return inert({ open() {}, close() {}, setColor() {}, value: '', color: { h: 0, s: 0, v: 0, a: 1 }, isOpen: false });
  registerMotion();
  const scope = createScope();
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };

  const alpha = Boolean(options.alpha);
  const format: ColorFormat = options.format === 'rgb' || options.format === 'hsl' ? options.format : 'hex';
  const label = options.label ?? 'Color';
  const inline = Boolean(options.inline);
  const swatches = options.swatches ?? DEFAULT_SWATCHES;
  const opaque = (color: Hsva) => (alpha ? { ...color } : { ...color, a: 1 });
  let current = opaque(toHsva(options.value ?? '#ff8800'));

  const made: Element[] = [];
  let trigger: HTMLButtonElement | null = null;
  let triggerSwatch: HTMLElement | null = null;
  let triggerLabel: HTMLElement | null = null;
  let dialogElement: HTMLDialogElement | null = null;
  if (!inline) {
    trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.dataset.mkColorTrigger = '';
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.disabled = Boolean(options.disabled);
    triggerSwatch = document.createElement('span');
    triggerSwatch.dataset.mkColorSwatch = '';
    triggerSwatch.setAttribute('aria-hidden', 'true');
    triggerLabel = document.createElement('span');
    triggerLabel.dataset.mkColorTriggerLabel = '';
    triggerLabel.setAttribute('aria-hidden', 'true');
    trigger.append(triggerSwatch, triggerLabel);
    dialogElement = document.createElement('dialog');
    // A class, not only an attribute: the copy that folds back into the swatch on close keeps classes only.
    dialogElement.className = 'mk-dialog mk-color-panel';
    dialogElement.dataset.mkColorPanel = '';
    dialogElement.setAttribute('aria-label', label);
    root.append(trigger, dialogElement);
    made.push(trigger, dialogElement);
  }

  const body = div('data-mk-color-panel-body');
  const areaHost = div('data-mk-color-area-host', 'mk-color-area');
  const hueHost = div('data-mk-color-hue', 'mk-color-slider');
  const alphaHost = alpha ? div('data-mk-color-alpha', 'mk-color-slider') : null;
  const row = div('data-mk-color-row');
  const fieldHost = div('data-mk-color-field-host', 'mk-color-field');
  row.append(fieldHost);
  let eyedropper: HTMLButtonElement | null = null;
  const EyeDropper = typeof window !== 'undefined' ? (window as unknown as { EyeDropper?: new () => EyeDropperLike }).EyeDropper : undefined;
  if (options.eyedropper !== false && typeof EyeDropper === 'function') {
    eyedropper = document.createElement('button');
    eyedropper.type = 'button';
    eyedropper.dataset.mkColorEyedropper = '';
    eyedropper.setAttribute('aria-label', 'Tomar un color de la pantalla');
    eyedropper.innerHTML = PIPETTE;
    eyedropper.disabled = Boolean(options.disabled);
    row.append(eyedropper);
  }
  const presetsHost = div('data-mk-color-swatches');
  presetsHost.setAttribute('role', 'group');
  presetsHost.setAttribute('aria-label', 'Colores guardados');
  const presets = swatches.map((swatch, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.mkColorPreset = '';
    button.dataset.mkIndex = String(index);
    button.setAttribute('aria-label', swatch);
    button.setAttribute('aria-pressed', 'false');
    button.disabled = Boolean(options.disabled);
    button.style.setProperty('--mk-color-swatch', formatColor(toHsva(swatch), 'rgb'));
    presetsHost.append(button);
    return button;
  });
  body.append(areaHost, hueHost, ...(alphaHost ? [alphaHost] : []), row);
  if (presets.length) body.append(presetsHost);
  if (dialogElement) dialogElement.append(body);
  else {
    root.append(body);
    made.push(body);
  }
  let hidden: HTMLInputElement | null = null;
  if (options.name) {
    hidden = document.createElement('input');
    hidden.type = 'hidden';
    hidden.name = options.name;
    root.append(hidden);
    made.push(hidden);
  }
  scope.add(() => made.forEach((node) => node.remove()));
  if (inline) scope.attr(root, 'data-mk-inline', '');
  scope.attr(root, 'data-mk-ready', '');
  // Listeners on the picker hear the picker, not its parts.
  for (const type of ['mk:input', 'mk:change']) scope.on(body, type, (event) => event.stopPropagation());

  const emit = (type: 'input' | 'change') => {
    const value = toHex(current);
    (type === 'input' ? options.onInput : options.onChange)?.(value, { ...current });
    root.dispatchEvent(new CustomEvent(`mk:${type}`, { bubbles: true, detail: { value, color: { ...current } } }));
  };

  const paintTrigger = (commit: boolean) => {
    if (hidden) hidden.value = toHex(current);
    if (!trigger || !triggerSwatch || !triggerLabel) return;
    const hex = toHex(current);
    triggerSwatch.style.setProperty('--mk-color-swatch', formatColor(current, 'rgb'));
    trigger.setAttribute('aria-label', `${label}: ${hex}`);
    if (commit && !reduced() && triggerLabel.textContent) keep(rollDigits(triggerLabel, hex, 1, 0.28));
    else if (commit || !triggerLabel.textContent) triggerLabel.textContent = hex;
  };
  const markPresets = () => {
    for (const preset of presets) {
      const on = sameColor(opaque(toHsva(preset.getAttribute('aria-label'))), current);
      preset.setAttribute('aria-pressed', String(on));
      preset.toggleAttribute('data-mk-checked', on);
    }
  };

  type Child = { setColor(color: Hsva, notify?: boolean): void; destroy(): void };
  const children: Child[] = [];
  const update = (next: Hsva, source: Child | null, commit: boolean, notify = true) => {
    if (scope.disposed) return;
    current = opaque(next);
    for (const child of children) if (child !== source) child.setColor(current, false);
    paintTrigger(commit);
    markPresets();
    if (!notify) return;
    emit('input');
    if (commit) emit('change');
  };
  const area: Child = createColorArea(areaHost, {
    value: current,
    label,
    disabled: options.disabled,
    onInput: (_, color) => update(color, area, false),
    onChange: (_, color) => update(color, area, true),
  });
  const hue: Child = createColorSlider(hueHost, {
    channel: 'hue',
    value: current,
    disabled: options.disabled,
    onInput: (_, color) => update(color, hue, false),
    onChange: (_, color) => update(color, hue, true),
  });
  const opacity: Child | null = alphaHost
    ? createColorSlider(alphaHost, {
        channel: 'alpha',
        value: current,
        disabled: options.disabled,
        onInput: (_, color) => update(color, opacity, false),
        onChange: (_, color) => update(color, opacity, true),
      })
    : null;
  const field: Child = createColorField(fieldHost, {
    value: current,
    format,
    alpha,
    label: 'Código de color',
    disabled: options.disabled,
    onChange: (_, color) => update(color, field, true),
  });
  children.push(area, hue, ...(opacity ? [opacity] : []), field);
  scope.add(() => children.forEach((child) => child.destroy()));
  paintTrigger(true);
  markPresets();

  scope.on(presetsHost, 'click', (event) => {
    const preset = (event.target as Element | null)?.closest<HTMLButtonElement>('[data-mk-color-preset]');
    if (!preset || options.disabled) return;
    keep(press(preset));
    update(toHsva(preset.getAttribute('aria-label'), current), null, true);
    if (!reduced()) keep(gsap.fromTo(preset, { scale: 0.85 }, { scale: 1, duration: 0.3, ease: EASE.pop, clearProps: 'scale,transform' }));
  });

  if (eyedropper && EyeDropper) {
    scope.on(eyedropper, 'click', () => {
      keep(press(eyedropper));
      new EyeDropper()
        .open()
        .then(({ sRGBHex }) => {
          if (scope.disposed) return;
          update(toHsva(sRGBHex, current), null, true);
          keep(ringPulse(triggerSwatch ?? areaHost));
        })
        // Escape or a refused permission: nothing changes.
        .catch(() => {});
    });
  }

  const panel = dialogElement
    ? createDialog(dialogElement, {
        placement: 'anchor',
        backdrop: false,
        drag: false,
        autoResize: false,
        triggers: false,
        animateContent: false,
        // Like a menu's options: the area, the sliders, the field and the swatches flow in while the surface grows.
        onOpen: () => keep(flowInMenu([...body.children])),
        onClose: () => trigger?.setAttribute('aria-expanded', 'false'),
      })
    : null;
  if (panel) scope.add(() => panel.destroy());
  const open = () => {
    if (!panel || !trigger || options.disabled || panel.isOpen) return;
    panel.open(trigger);
    trigger.setAttribute('aria-expanded', 'true');
  };
  if (trigger && panel) {
    scope.on(trigger, 'click', () => {
      if (panel.isOpen) panel.close();
      else open();
    });
  }
  scope.add(() => {
    for (const effect of effects) effect.kill();
    effects.clear();
    gsap.killTweensOf(presets);
  });

  return {
    open,
    close: () => panel?.close(),
    setColor(next, notify = true) {
      const target = opaque(toHsva(next, current));
      if (sameColor(target, current) && target.h === current.h) return;
      update(target, null, true, notify);
    },
    get value() {
      return toHex(current);
    },
    get color() {
      return { ...current };
    },
    get isOpen() {
      return panel?.isOpen ?? false;
    },
    destroy: () => scope.dispose(),
  };
}
