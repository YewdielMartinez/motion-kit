import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';

/*
 * Local clock (DOVV Studio contact: "20:48 local time"): the time in a given
 * zone, refreshed on the minute (or the second). A <time> element also gets
 * its datetime attribute. The text node is replaced; destroy() puts it back.
 */

export interface LocalClockOptions {
  /** IANA zone, e.g. "America/Mexico_City". The visitor's zone by default. */
  timeZone?: string;
  locale?: string;
  hour12?: boolean;
  seconds?: boolean;
  /** Full control over the format (overrides hour12/seconds). */
  format?: Intl.DateTimeFormatOptions;
}

export interface LocalClockInstance extends Instance {
  /** Text currently shown. */
  readonly text: string;
}

export function createLocalClock(root: HTMLElement | null, options: LocalClockOptions = {}): LocalClockInstance {
  if (!root) return inert({ text: '' });
  const scope = createScope();
  const original = [...root.childNodes];
  scope.add(() => root.replaceChildren(...original));
  scope.attr(root, 'data-mk-ready', '');
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat(options.locale ?? 'es', options.format ?? {
      hour: '2-digit',
      minute: '2-digit',
      ...(options.seconds ? { second: '2-digit' } : {}),
      hour12: options.hour12 ?? false,
      timeZone: options.timeZone,
    });
  } catch {
    // Unknown zone or locale: the visitor's own.
    formatter = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hour12: options.hour12 ?? false });
  }
  let text = '';
  const isTime = root instanceof HTMLTimeElement;
  const render = () => {
    const now = new Date();
    text = formatter.format(now);
    if (root.textContent !== text) root.textContent = text;
    if (isTime) scope.attr(root, 'datetime', now.toISOString());
  };
  const step = options.seconds || options.format?.second ? 1000 : 60000;
  const schedule = () => {
    // Land just after the next boundary so the minute flips with the system clock.
    const wait = step - (Date.now() % step) + 20;
    scope.timeout(() => { if (!scope.disposed) { render(); schedule(); } }, wait);
  };
  render();
  schedule();
  return { get text() { return text; }, destroy: () => scope.dispose() };
}
