import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createTooltip, type TooltipInstance } from './engine';

/**
 * <mk-tooltip class="mk-tooltip" content="Copiar enlace"><button>…</button></mk-tooltip>
 * Without `content`, the trigger's title. Emits mk:open-change ({open}).
 */
export class MkTooltipElement extends MkElement<TooltipInstance> {
  static options: Record<string, OptionType> = { content: 'string', placement: 'string', openDelay: 'number', closeDelay: 'number', interactive: 'boolean', arrow: 'boolean' };

  protected create(options: Record<string, unknown>) {
    return createTooltip(this, options);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'content') this.instance.setContent(next ?? '');
    else super.attributeChangedCallback(name, previous, next);
  }
}

export const defineTooltip = () => defineElement('mk-tooltip', MkTooltipElement);
