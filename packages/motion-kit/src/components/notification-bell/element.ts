import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createNotificationBell, type NotificationBellInstance } from './engine';

/**
 * <mk-notification-bell class="mk-notification-bell" count="2"></mk-notification-bell>
 * el.notify('Nueva cita a las 10:00') rings it. Emits mk:open on click and mk:count when the count changes.
 */
export class MkNotificationBellElement extends MkElement<NotificationBellInstance> {
  static options: Record<string, OptionType> = { count: 'number', label: 'string', messageDuration: 'number', max: 'number' };

  protected create(options: Record<string, unknown>) {
    let made: HTMLButtonElement | null = null;
    if (!this.querySelector('button')) {
      made = document.createElement('button');
      made.type = 'button';
      this.append(made);
    }
    const engine = createNotificationBell(this, options);
    if (made) {
      const destroy = engine.destroy;
      engine.destroy = () => {
        destroy();
        made!.remove();
      };
    }
    return engine;
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    if (name === 'count') this.instance.setCount(Number(next) || 0);
    else super.attributeChangedCallback(name, previous, next);
  }

  notify(message?: string) {
    this.instance?.notify(message);
  }

  clear() {
    this.instance?.clear();
  }

  get count() {
    return this.instance?.count ?? 0;
  }
}

export const defineNotificationBell = () => defineElement('mk-notification-bell', MkNotificationBellElement);
