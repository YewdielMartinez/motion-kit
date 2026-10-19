import type { Instance } from '../core/types';

/*
 * Base for motion-kit custom elements (Astro / plain HTML). Light DOM only, so
 * themes and project CSS reach the markup. Attributes map to engine options
 * (kebab-case → camelCase); the engine is created on connect, recreated when an
 * observed attribute changes, and destroyed on disconnect.
 */

export type OptionType = 'string' | 'number' | 'boolean' | 'list' | 'json';

/** `HTMLElement` in the browser; an empty class during SSR so importing never throws. */
export const SafeHTMLElement = (typeof HTMLElement === 'undefined' ? class {} : HTMLElement) as typeof HTMLElement;

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

export abstract class MkElement<I extends Instance = Instance> extends SafeHTMLElement {
  /** Option name (camelCase) → how to read its attribute. */
  static options: Record<string, OptionType> = {};

  static get observedAttributes() {
    return Object.keys(this.options).map(kebab);
  }

  /** The live engine (null while disconnected). */
  instance: I | null = null;

  protected abstract create(options: Record<string, unknown>): I;

  /** Options read from the attributes now. */
  get options(): Record<string, unknown> {
    const types = (this.constructor as typeof MkElement).options;
    const options: Record<string, unknown> = {};
    for (const [name, type] of Object.entries(types)) {
      const raw = this.getAttribute(kebab(name));
      if (type === 'boolean') {
        if (raw !== null) options[name] = raw !== 'false';
        continue;
      }
      if (raw === null) continue;
      if (type === 'number') {
        const value = Number(raw);
        if (Number.isFinite(value)) options[name] = value;
      } else if (type === 'list') options[name] = raw.split(',').map((item) => item.trim()).filter(Boolean);
      else if (type === 'json') {
        try {
          options[name] = JSON.parse(raw);
        } catch {
          // Ignore malformed JSON: the engine keeps its default.
        }
      } else options[name] = raw;
    }
    return options;
  }

  connectedCallback() {
    if (!this.instance) this.instance = this.create(this.options);
  }

  disconnectedCallback() {
    this.instance?.destroy();
    this.instance = null;
  }

  attributeChangedCallback(_name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.isConnected || !this.instance) return;
    this.instance.destroy();
    this.instance = this.create(this.options);
  }
}

/** customElements.define once; later calls with the same name are ignored. */
export function defineElement(name: string, ctor: CustomElementConstructor) {
  if (typeof customElements === 'undefined' || customElements.get(name)) return;
  customElements.define(name, ctor);
}
