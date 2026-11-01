import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createNotificationStack, type NotificationStackInstance, type NotificationStackOptions, type NotificationStackItem } from './engine';

export class MkNotificationStackElement extends MkElement<NotificationStackInstance> {
  static options: Record<string, OptionType> = {"items":"json","expanded":"boolean","direction":"string","duration":"number","disabled":"boolean","label":"string","labels":"json"};
  protected create(options: Record<string, unknown>) { return createNotificationStack(this, options); }
  setOptions(options: Partial<NotificationStackOptions>) { this.instance?.setOptions(options); }

  push(item: NotificationStackItem) { this.instance?.push(item); }
  dismiss(id: string) { this.instance?.dismiss(id); }
  clear() { this.instance?.clear(); }
  expand() { this.instance?.expand(); }
  collapse() { this.instance?.collapse(); }
  toggle() { this.instance?.toggle(); }
  get expanded() { return this.instance?.expanded ?? false; }
  set expanded(value: boolean) { this.instance?.setOptions({ expanded: value }); }
  get items() { return [...(this.instance?.items ?? [])]; }
  set items(value: NotificationStackItem[]) { this.instance?.setOptions({ items: value }); }
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.isConnected || !this.instance) return;
    const option = name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
    const defaults: Record<string, unknown> = {"items":[],"expanded":false,"direction":"down","duration":6000,"disabled":false,"label":"Notificaciones","labels":{}};
    this.instance.setOptions({ [option]: this.options[option] ?? defaults[option] });
  }
}
export const defineNotificationStack = () => defineElement('mk-notification-stack', MkNotificationStackElement);
