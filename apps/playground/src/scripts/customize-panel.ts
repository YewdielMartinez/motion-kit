import { press, ringPulse } from '@yewdiel21/motion-kit';
import { defineElements } from '@yewdiel21/motion-kit/elements';
import { formatValue, type ControlSpec, type CustomizeValues, type PropSpec, type PropValue } from '../lib/customize';

/*
 * "Personalizar" panel of a component page. Only values the user touched are
 * applied (untouched props keep the component's theme-aware defaults):
 * - css  → custom property on every [data-customize-target];
 * - attr → attribute of the Vanilla target (<mk-*> recreates its engine);
 * - all  → window.__mkCustomize + `mk:customize` for React demos (useCustomize).
 * New targets (React hydration, remounts) receive the current values.
 */

type LiveProp = Pick<PropSpec, 'name' | 'default' | 'css' | 'attr'> & { control: ControlSpec };

interface RangeElement extends HTMLElement {
  formatValue?: (value: number) => string;
  instance?: { setValue(value: number | number[], notify?: boolean): void } | null;
}

export function initCustomizePanel(): () => void {
  const panel = document.querySelector<HTMLElement>('[data-customize]');
  if (!panel) return () => {};
  defineElements(['mk-color-field', 'mk-range-slider', 'mk-select', 'mk-scroll-area']);

  const props: LiveProp[] = JSON.parse(panel.dataset.customizeSpec ?? '[]');
  const byName = new Map(props.map((prop) => [prop.name, prop]));
  const changed: CustomizeValues = {};
  const touchedAttrs = new Map<HTMLElement, Map<string, string | null>>();
  const abort = new AbortController();
  const listen = { signal: abort.signal };
  const reset = panel.querySelector<HTMLButtonElement>('[data-customize-reset]');
  let frame = 0;

  const isVanilla = (target: HTMLElement) => !!target.closest('[data-stage-panel="vanilla"]') || !target.closest('[data-stage-panel]');

  const applyTo = (target: HTMLElement) => {
    const entries = Object.entries(changed);
    // Attributes first: an <mk-*> recreates its engine on change, and an engine's
    // destroy() may restore the original style attribute.
    for (const [name, value] of entries) {
      const prop = byName.get(name);
      if (!prop) continue;
      if (prop.attr && isVanilla(target)) {
        const next = String(value);
        if (target.getAttribute(prop.attr) === next) continue;
        let saved = touchedAttrs.get(target);
        if (!saved) touchedAttrs.set(target, (saved = new Map()));
        if (!saved.has(prop.attr)) saved.set(prop.attr, target.getAttribute(prop.attr));
        target.setAttribute(prop.attr, next);
      }
    }
    for (const [name, value] of entries) {
      const prop = byName.get(name);
      if (prop?.css) target.style.setProperty(prop.css, formatValue(prop as PropSpec, value));
    }
  };

  const publish = () => {
    window.__mkCustomize = { ...changed };
    window.dispatchEvent(new CustomEvent('mk:customize', { detail: { values: { ...changed } } }));
  };

  const flush = () => {
    frame = 0;
    for (const target of document.querySelectorAll<HTMLElement>('[data-customize-target]')) applyTo(target);
    publish();
    if (reset) reset.disabled = Object.keys(changed).length === 0;
    for (const row of panel.querySelectorAll<HTMLElement>('[data-customize-row]')) {
      row.toggleAttribute('data-changed', row.dataset.customizeRow! in changed);
    }
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(flush);
  };

  const set = (name: string, value: PropValue) => {
    const prop = byName.get(name);
    if (!prop) return;
    if (value === prop.default) delete changed[name];
    else changed[name] = value;
    // A prop back at its default must leave the target as the component styles it.
    if (!(name in changed)) clear([name]);
    schedule();
  };

  /** Remove what the panel wrote for these props (all when omitted). */
  const clear = (names = props.map((prop) => prop.name)) => {
    for (const target of document.querySelectorAll<HTMLElement>('[data-customize-target]')) {
      for (const name of names) {
        const prop = byName.get(name);
        if (prop?.css) target.style.removeProperty(prop.css);
        if (prop?.attr) {
          const saved = touchedAttrs.get(target);
          if (saved?.has(prop.attr)) {
            const original = saved.get(prop.attr)!;
            if (original === null) target.removeAttribute(prop.attr);
            else target.setAttribute(prop.attr, original);
            saved.delete(prop.attr);
          }
        }
      }
      if (target.getAttribute('style') === '') target.removeAttribute('style');
    }
  };

  for (const row of panel.querySelectorAll<HTMLElement>('[data-customize-row]')) {
    const name = row.dataset.customizeRow!;
    const prop = byName.get(name);
    const input = row.querySelector<HTMLElement>('[data-customize-input]');
    if (!prop || !input) continue;
    const kind = prop.control.kind;
    if (kind === 'color') {
      input.addEventListener('mk:change', (event) => set(name, String((event as CustomEvent<{ value: string }>).detail.value)), listen);
      // Live while typing a complete hex.
      input.addEventListener('input', (event) => {
        const text = (event.target as HTMLInputElement).value?.trim();
        if (text && /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(text)) set(name, text);
      }, listen);
    } else if (kind === 'range') {
      const range = input as RangeElement;
      const unit = range.dataset.unit ?? '';
      const step = prop.control.kind === 'range' ? prop.control.step ?? 1 : 1;
      const decimals = Math.max(0, (String(step).split('.')[1] ?? '').length);
      range.formatValue = (value: number) => `${value.toFixed(decimals)}${unit}`;
      const read = (event: Event) => {
        const raw = (event as CustomEvent<{ value: number | number[] }>).detail.value;
        set(name, Number(Array.isArray(raw) ? raw[0] : raw));
      };
      input.addEventListener('mk:input', read, listen);
      input.addEventListener('mk:change', read, listen);
    } else if (kind === 'toggle') {
      input.addEventListener('change', () => {
        press(input);
        set(name, (input as HTMLInputElement).checked);
      }, listen);
    } else if (kind === 'select') {
      input.addEventListener('mk:change', (event) => set(name, String((event as CustomEvent<{ value: string }>).detail.value)), listen);
    } else {
      input.addEventListener('input', () => set(name, (input as HTMLInputElement).value), listen);
    }
  }

  reset?.addEventListener('click', () => {
    press(reset);
    for (const row of panel.querySelectorAll<HTMLElement>('[data-customize-row]')) {
      const prop = byName.get(row.dataset.customizeRow!);
      const input = row.querySelector<HTMLElement>('[data-customize-input]');
      if (!prop || !input || !(prop.name in changed)) continue;
      const value = prop.default;
      if (prop.control.kind === 'color') input.setAttribute('value', String(value));
      else if (prop.control.kind === 'range') (input as RangeElement).instance?.setValue(Number(value), false);
      else if (prop.control.kind === 'toggle') (input as HTMLInputElement).checked = value === true;
      else if (prop.control.kind === 'select') input.setAttribute('value', String(value));
      else (input as HTMLInputElement).value = String(value ?? '');
    }
    for (const key of Object.keys(changed)) delete changed[key];
    clear();
    flush();
    ringPulse(panel.querySelector<HTMLElement>('.doc-customize__grid'));
  }, listen);

  // Targets that appear later (React hydration, Vanilla/React tab remounts).
  const stage = document.querySelector<HTMLElement>('[data-stage-panels]');
  const observer = new MutationObserver((records) => {
    if (!Object.keys(changed).length) return;
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof HTMLElement)) continue;
        if (node.matches('[data-customize-target]')) applyTo(node);
        for (const target of node.querySelectorAll<HTMLElement>('[data-customize-target]')) applyTo(target);
      }
    }
  });
  if (stage) observer.observe(stage, { childList: true, subtree: true });

  return () => {
    abort.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}
