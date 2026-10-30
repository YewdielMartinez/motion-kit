import { gsap, EASE, Flip, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { TIMING } from '../../core/timing';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { dayKey, fromJson } from '../../core/dates';
import { dayLabel, everyMinute, fullTime, relativeTime, toTime, type TimeInput } from '../../core/relative-time';
import { blurIn, collapse } from '../../motion/micro';

/*
 * Timeline: events in order along a rail — dots with an icon or a state, a
 * time ("hace 2 h", the full date in its title; refreshed every minute), a
 * title, a description and small meta. When it comes into view the rail draws
 * itself from the first dot (.8 s, wipe) and the events cascade in out of a
 * blur (60 ms apart); the done stretch of the rail is filled in the accent up
 * to the current event, whose dot breathes. add() drops an event in at the
 * start or the end: the others glide to make room (layout reflow, the rail
 * following), it comes in out of a blur, its dot pops and a soft highlight
 * fades behind it; update() changes one in place (a new state pops its dot);
 * remove() folds one away. 'alternate' puts the events on both sides of the
 * rail when there is room; `group` heads each day with a chip on the rail.
 */

export type TimelineStatus = 'done' | 'current' | 'upcoming' | 'error';

export interface TimelineEvent {
  id: string;
  title: string;
  description?: string;
  time?: TimeInput;
  status?: TimelineStatus;
  /** A short glyph in the dot (an emoji or one or two letters). */
  icon?: string;
  /** Small text under it (an author, a place). */
  meta?: string;
}

export interface TimelineOptions {
  events?: TimelineEvent[];
  /** 'start' (default): the rail on the left; 'alternate': both sides on wide screens. */
  layout?: 'start' | 'alternate';
  /** A heading for each day (default false). */
  group?: boolean;
  /** Times as "hace 2 h", refreshed every minute (default true); false shows the date and time. */
  relative?: boolean;
  locale?: string;
  /** Accessible name of the list (default 'Historial'). */
  label?: string;
}

export interface TimelineInstance extends Instance {
  add(event: TimelineEvent, at?: 'start' | 'end'): void;
  update(id: string, patch: Partial<Omit<TimelineEvent, 'id'>>): void;
  remove(id: string): void;
  setEvents(events: TimelineEvent[]): void;
  readonly events: TimelineEvent[];
}

const STATUS_LABEL: Record<TimelineStatus, string> = { done: 'Hecho', current: 'En curso', upcoming: 'Pendiente', error: 'Con error' };

/** Events written as <li data-status data-time data-icon>Title<p>description</p></li>. */
const readAuthored = (root: HTMLElement): TimelineEvent[] =>
  [...root.querySelectorAll<HTMLElement>(':scope > ol > li, :scope > ul > li')].map((item, i) => {
    const description = item.querySelector('p')?.textContent?.trim();
    const title = [...item.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE || (node instanceof HTMLElement && node.tagName !== 'P')).map((node) => node.textContent).join('').trim();
    return {
      id: item.id || `e${i}`,
      title,
      description,
      time: item.dataset.time,
      status: item.dataset.status as TimelineStatus | undefined,
      icon: item.dataset.icon,
      meta: item.dataset.meta,
    };
  });

export function createTimeline(root: HTMLElement | null, options: TimelineOptions = {}): TimelineInstance {
  if (!root) return inert({ add() {}, update() {}, remove() {}, setEvents() {}, events: [] });
  registerMotion();
  const scope = createScope();
  const locale = options.locale ?? root.closest('[lang]')?.getAttribute('lang') ?? 'es';
  const relative = options.relative !== false;
  // JSON text too (data-mk-events through autoInit).
  let events = (fromJson(options.events) ?? readAuthored(root)).map((event) => ({ ...event }));
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };

  // Authored markup stays, out of sight; the engine draws its own list.
  const holder = document.createElement('div');
  holder.hidden = true;
  holder.append(...root.childNodes);
  const list = document.createElement('ol');
  list.dataset.mkTimelineList = '';
  list.setAttribute('aria-label', options.label ?? 'Historial');
  const rail = document.createElement('span');
  rail.dataset.mkTlRail = '';
  rail.setAttribute('aria-hidden', 'true');
  const progress = document.createElement('span');
  progress.dataset.mkTlProgress = '';
  rail.append(progress);
  const wrap = document.createElement('div');
  wrap.dataset.mkTlWrap = '';
  wrap.append(rail, list);
  root.append(wrap);
  scope.add(() => {
    for (const effect of effects) effect.kill();
    effects.clear();
    wrap.remove();
    root.append(...holder.childNodes);
  });
  scope.attr(root, 'data-mk-layout', options.layout === 'alternate' ? 'alternate' : 'start');
  scope.attr(root, 'data-mk-ready', '');

  const timeText = (date: Date) => (relative ? relativeTime(date, new Date(), locale) : fullTime(date, locale));

  const item = (event: TimelineEvent) => {
    const li = document.createElement('li');
    li.dataset.mkTlItem = '';
    li.dataset.id = event.id;
    li.dataset.status = event.status ?? 'done';
    const dot = document.createElement('span');
    dot.dataset.mkTlDot = '';
    dot.setAttribute('aria-hidden', 'true');
    dot.textContent = event.icon ?? '';
    const body = document.createElement('div');
    body.dataset.mkTlBody = '';
    const date = toTime(event.time);
    if (date) {
      const time = document.createElement('time');
      time.dataset.mkTlTime = '';
      time.dateTime = date.toISOString();
      time.title = fullTime(date, locale);
      time.textContent = timeText(date);
      body.append(time);
    }
    const title = document.createElement('strong');
    title.dataset.mkTlTitle = '';
    title.textContent = event.title;
    body.append(title);
    if (event.status && event.status !== 'done') {
      const state = document.createElement('span');
      state.className = 'mk-sr-only';
      state.textContent = ` (${STATUS_LABEL[event.status]})`;
      title.append(state);
    }
    if (event.description) {
      const description = document.createElement('p');
      description.dataset.mkTlDescription = '';
      description.textContent = event.description;
      body.append(description);
    }
    if (event.meta) {
      const meta = document.createElement('span');
      meta.dataset.mkTlMeta = '';
      meta.textContent = event.meta;
      body.append(meta);
    }
    li.append(dot, body);
    return li;
  };

  const heading = (date: Date) => {
    const li = document.createElement('li');
    li.dataset.mkTlDay = '';
    li.dataset.day = dayKey(date);
    li.setAttribute('role', 'presentation');
    li.dataset.flipId = `day-${li.dataset.day}`;
    li.textContent = dayLabel(date, new Date(), locale);
    return li;
  };

  /** The rail runs from the first dot to the last; its filled part reaches the current (or last done) event. */
  const measureRail = () => {
    const dots = [...list.querySelectorAll<HTMLElement>('[data-mk-tl-dot]')];
    if (!dots.length) {
      rail.hidden = true;
      return;
    }
    rail.hidden = false;
    // Centres measured against the wrapper, whatever positions the items.
    const base = wrap.getBoundingClientRect().top;
    const centre = (dot: HTMLElement) => {
      const box = dot.getBoundingClientRect();
      return box.top - base + box.height / 2;
    };
    const top = centre(dots[0]!);
    const bottom = centre(dots[dots.length - 1]!);
    rail.style.top = `${top}px`;
    rail.style.height = `${Math.max(0, bottom - top)}px`;
    const reached = [...list.querySelectorAll<HTMLElement>('[data-mk-tl-item]')].filter((li) => li.dataset.status === 'done' || li.dataset.status === 'current');
    const last = reached[reached.length - 1]?.querySelector<HTMLElement>('[data-mk-tl-dot]');
    progress.style.height = `${last ? Math.max(0, centre(last) - top) : 0}px`;
  };
  const itemOf = (id: string) => [...list.querySelectorAll<HTMLElement>('[data-mk-tl-item]')].find((li) => li.dataset.id === id) ?? null;

  const render = () => {
    const nodes: HTMLElement[] = [];
    let day = '';
    events.forEach((event, i) => {
      const date = toTime(event.time);
      if (options.group && date && dayKey(date) !== day) {
        day = dayKey(date);
        nodes.push(heading(date));
      }
      const element = item(event);
      // 'alternate': the events take turns on each side of the rail.
      element.dataset.side = i % 2 ? 'end' : 'start';
      element.dataset.flipId = event.id;
      nodes.push(element);
    });
    list.replaceChildren(...nodes);
    measureRail();
  };

  const refreshTimes = () => {
    for (const time of list.querySelectorAll<HTMLTimeElement>('[data-mk-tl-time]')) time.textContent = timeText(new Date(time.dateTime));
    if (options.group) for (const day of list.querySelectorAll<HTMLElement>('[data-mk-tl-day]')) day.textContent = dayLabel(toTime(day.dataset.day!)!, new Date(), locale);
  };
  if (relative) scope.add(everyMinute(refreshTimes));
  if (typeof ResizeObserver === 'function') scope.observe(new ResizeObserver(() => measureRail())).observe(list);

  /** The entrance: the rail draws, the events cascade in. */
  const enter = () => {
    if (reduced()) return;
    keep(gsap.fromTo(rail, { scaleY: 0 }, { scaleY: 1, transformOrigin: '50% 0%', duration: 0.8, ease: EASE.wipe, clearProps: 'transform' }));
    keep(blurIn([...list.children], { from: 'rise', stagger: 0.06 }));
  };

  render();
  if (typeof IntersectionObserver === 'function' && !reduced()) {
    gsap.set([rail, ...list.children], { opacity: 0 });
    const observer = scope.observe(
      new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        gsap.set([rail, ...list.children], { clearProps: 'opacity' });
        enter();
      }, { threshold: 0.15 }),
    );
    observer.observe(root);
  }

  return {
    add(event, at = 'end') {
      if (scope.disposed) return;
      // What is there glides to make room (the rail follows); the new event and a new day come in.
      const state = reduced() ? null : Flip.getState([...list.children]);
      events = at === 'start' ? [{ ...event }, ...events] : [...events, { ...event }];
      render();
      const added = itemOf(event.id);
      if (!added || !state) return;
      added.setAttribute('data-mk-tl-fresh', '');
      scope.timeout(() => added.removeAttribute('data-mk-tl-fresh'), 1800);
      keep(
        Flip.from(state, {
          targets: [...list.children],
          duration: TIMING.layoutTravel,
          ease: EASE.layoutReflow,
          onUpdate: measureRail,
          onComplete: measureRail,
          onEnter: (entering) =>
            gsap.fromTo(entering, { opacity: 0, y: at === 'start' ? -16 : 16, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.45, ease: 'power2.out', clearProps: 'opacity,transform,filter' }),
        }),
      );
      const dot = added.querySelector<HTMLElement>('[data-mk-tl-dot]')!;
      keep(gsap.fromTo(dot, { scale: 0 }, { scale: 1, duration: 0.4, delay: 0.12, ease: EASE.pop, clearProps: 'transform' }));
    },
    update(id, patch) {
      const event = events.find((entry) => entry.id === id);
      if (!event || scope.disposed) return;
      const statusChanged = patch.status && patch.status !== event.status;
      Object.assign(event, patch);
      render();
      const dot = itemOf(id)?.querySelector<HTMLElement>('[data-mk-tl-dot]');
      if (statusChanged && dot && !reduced()) keep(gsap.fromTo(dot, { scale: 0.6 }, { scale: 1, duration: 0.4, ease: EASE.pop, clearProps: 'transform' }));
    },
    remove(id) {
      const element = itemOf(id);
      events = events.filter((event) => event.id !== id);
      if (!element) return render();
      if (reduced()) return render();
      keep(collapse(element, { onComplete: render }));
    },
    setEvents(next) {
      if (scope.disposed) return;
      events = next.map((event) => ({ ...event }));
      render();
      if (!reduced()) keep(blurIn([...list.children], { from: 'rise', stagger: 0.04 }));
    },
    get events() {
      return events.map((event) => ({ ...event }));
    },
    destroy: () => scope.dispose(),
  };
}
