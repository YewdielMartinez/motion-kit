import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createAmbientBar, type AmbientBarBadge, type AmbientBarInstance, type AmbientBarItem, type AmbientBarOptions, type AmbientBarSource } from './engine';

/**
 * <mk-ambient-bar class="mk-ambient-bar" label="Principal" default-value="inicio">
 *   <a href="/" data-value="inicio"><span class="mk-icon" aria-hidden="true">home</span>Inicio</a>…
 * </mk-ambient-bar>
 * or items='[{"value":"inicio","label":"Inicio","icon":"home"}]'. A tab takes data-value and data-badge.
 * Attributes: value, default-value, source (selector), sample-rate, intensity, rim, blur, position, hide-on-scroll,
 * scroller (selector), mode (nav|tabs), label, entrance, bar-color, pill-color, text-color, active-text-color,
 * badge-color, badge-text-color. Emits mk:change ({ value, index, item, element, originalEvent }).
 * Changing `value` moves the pill; any other attribute keeps the chosen tab.
 */
export class MkAmbientBarElement extends MkElement<AmbientBarInstance> {
  static options: Record<string, OptionType> = {
    items: 'json',
    value: 'string',
    defaultValue: 'string',
    source: 'string',
    sampleRate: 'number',
    intensity: 'number',
    rim: 'number',
    blur: 'number',
    position: 'string',
    hideOnScroll: 'boolean',
    scroller: 'string',
    mode: 'string',
    label: 'string',
    entrance: 'boolean',
    barColor: 'string',
    pillColor: 'string',
    textColor: 'string',
    activeTextColor: 'string',
    badgeColor: 'string',
    badgeTextColor: 'string',
  };

  private kept: string | undefined;
  private started = false;

  protected create(options: Record<string, unknown>) {
    const instance = createAmbientBar(this, {
      ...(options as AmbientBarOptions),
      items: Array.isArray(options.items) ? (options.items as AmbientBarItem[]) : undefined,
      value: this.kept ?? (options.value as string | undefined),
      // Rebuilt for an attribute: it does not enter again.
      entrance: !this.started && options.entrance !== false,
    });
    this.started = true;
    return instance;
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'value') {
      if (next !== null) this.instance.select(next);
      return;
    }
    this.kept = this.instance.value;
    super.attributeChangedCallback(name, previous, next);
    this.kept = undefined;
  }

  select(value: string) {
    this.instance?.select(value);
  }

  setBadge(value: string, badge: AmbientBarBadge) {
    this.instance?.setBadge(value, badge);
  }

  setSource(source: AmbientBarSource) {
    this.instance?.setSource(source);
  }

  get value() {
    return this.instance?.value ?? '';
  }
}

export const defineAmbientBar = () => defineElement('mk-ambient-bar', MkAmbientBarElement);
