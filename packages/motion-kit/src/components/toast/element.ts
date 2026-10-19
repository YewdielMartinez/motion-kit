import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createToaster, type ToasterInstance } from './engine';

/**
 * <mk-toaster dismiss-label="Cerrar"></mk-toaster> — mount once; then call
 * `toast('Copiado', { origin: button })` from anywhere.
 */
export class MkToasterElement extends MkElement<ToasterInstance> {
  static options: Record<string, OptionType> = { dismissLabel: 'string' };

  protected create(options: Record<string, unknown>) {
    const host = document.createElement('div');
    host.className = 'mk-toaster';
    this.append(host);
    const toaster = createToaster(host, { labels: { dismiss: options.dismissLabel as string | undefined } });
    return {
      destroy: () => {
        toaster.destroy();
        host.remove();
      },
    };
  }
}

export const defineToaster = () => defineElement('mk-toaster', MkToasterElement);
