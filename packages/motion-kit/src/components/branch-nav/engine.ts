import { gsap, EASE, registerMotion } from '../../core/gsap';
import { requestFrame } from '../../core/frame';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, warnOnce, type Instance } from '../../core/types';
import { press, shake } from '../../motion/micro';

/*
 * Branch nav: a docs-style tree menu. A rail runs down the left edge with a
 * bright marker beside the active section's header; under each open section a
 * trunk drops from the header and every child gets a curved branch (SVG
 * strokes in one solid colour, so joints never darken). The active child's
 * branch, and the trunk leading to it, are drawn in the accent.
 * Choosing another child makes the accent travel: it retracts from the old
 * branch back to where the two routes part, runs along the trunk and draws
 * into the new branch (drawDuration, kit in-out curve, interruptible from
 * wherever the head is). The marker glides to a new section with the swing
 * curve (EASE.swatch) and stretches on the way; the new icon pops on arrival.
 * A section header folds its children (foldDuration): the rows blur out while
 * the group closes and its lines retract into the header; opening grows them
 * back down with the signature curve. A section without children is a leaf
 * and selects. Keyboard: ↑ ↓ Home End move, ← folds (or goes to the header),
 * → unfolds (or enters), Enter/Space select. Links keep their href.
 */

export interface BranchNavChild {
  value: string;
  label: string;
  /** Material Symbols name (`download`) or an inline `<svg>` string. */
  icon?: string;
  href?: string;
  disabled?: boolean;
}

export interface BranchNavItem {
  label: string;
  /** A section without children is a leaf: it selects this value. */
  value?: string;
  href?: string;
  disabled?: boolean;
  /** A section with children folds. */
  children?: BranchNavChild[];
}

export interface BranchNavOptions {
  items?: BranchNavItem[];
  /** Section(s) open at the start: an index, a list, or -1 for none (default 0). */
  defaultOpen?: number | number[] | string | string[];
  /** Active value at the start; empty picks the first child of the first open section. */
  defaultActive?: string;
  onSelect?: (value: string, item: BranchNavItem | BranchNavChild) => void;
  onToggle?: (index: number, open: boolean) => void;
  /** Ink: section headers; idle text and hover tints are mixes of it. */
  color?: string;
  /** Active line, active label and the rail marker. */
  accentColor?: string;
  /** Rail, trunks and branches (solid). */
  lineColor?: string;
  /** Width: px, or any CSS length ('100%', 'auto', '18rem', 'fit-content'). Default '100%': it fills its container. */
  width?: number | string;
  /** Minimum width: px or a CSS length (default 0). */
  minWidth?: number | string;
  /** Maximum width: px or a CSS length (default '100%'). */
  maxWidth?: number | string;
  /** Row height in px with a fine pointer (default 36); touch screens use at least 44 (--mk-branch-nav-row-touch). */
  rowHeight?: number;
  /** x of the children's content (px from the header's text). */
  indent?: number;
  /** x of the trunk (px from the header's text). */
  trunk?: number;
  /** Corner radius of each branch. */
  radius?: number;
  lineWidth?: number;
  /** Rows in px; headers are 1 px larger. */
  fontSize?: number;
  /** ms for the accent to travel between branches (default 400). */
  drawDuration?: number;
  /** ms to fold or unfold a section (default 300). */
  foldDuration?: number;
  /** Accessible name of the navigation (default 'Navegación'). */
  label?: string;
  /** Text shown when there are no items (default 'Sin secciones'). */
  emptyText?: string;
}

export interface BranchNavInstance extends Instance {
  /** Make `value` active (opens its section). notify calls onSelect. */
  select(value: string, notify?: boolean): void;
  /** Fold or unfold section `index` (toggles without `open`). */
  toggle(index: number, open?: boolean, notify?: boolean): void;
  /** Change visual options and timings in place; keys set to undefined go back to the theme. */
  update(options: Partial<BranchNavOptions>): void;
  readonly active: string;
  /** Indexes of the open sections. */
  readonly open: number[];
}

/** Options update() applies in place, with the custom property each one drives. */
const VARS = {
  color: ['--mk-branch-nav-color', ''],
  accentColor: ['--mk-branch-nav-accent', ''],
  lineColor: ['--mk-branch-nav-line', ''],
  width: ['--mk-branch-nav-width', 'px'],
  minWidth: ['--mk-branch-nav-min-width', 'px'],
  maxWidth: ['--mk-branch-nav-max-width', 'px'],
  rowHeight: ['--mk-branch-nav-row', 'px'],
  indent: ['--mk-branch-nav-indent', 'px'],
  trunk: ['--mk-branch-nav-trunk', 'px'],
  radius: ['--mk-branch-nav-radius', 'px'],
  lineWidth: ['--mk-branch-nav-line-width', 'px'],
  fontSize: ['--mk-branch-nav-font-size', 'px'],
} as const satisfies Partial<Record<keyof BranchNavOptions, readonly [string, string]>>;

type VisualKey = keyof typeof VARS;
export const BRANCH_NAV_LIVE: ReadonlyArray<keyof BranchNavOptions> = [...(Object.keys(VARS) as VisualKey[]), 'drawDuration', 'foldDuration'];

const SVG_NS = 'http://www.w3.org/2000/svg';
const CHEVRON = 'M6 9.5l6 6 6-6';
/** Space between the end of a branch and the row's content. */
const GAP = 7;
/** The rows reach this far left of their content, for the focus ring. */
const PAD = 6;
let sequence = 0;

interface Geometry {
  row: number;
  indent: number;
  trunk: number;
  radius: number;
}

interface Child {
  data: BranchNavChild;
  index: number;
  section: Section;
  el: HTMLElement;
  icon: HTMLElement | null;
  elbow: SVGPathElement;
  accent: SVGPathElement;
  /** Where its branch leaves the trunk, and the length of the trunk + branch route. */
  start: number;
  elbowLength: number;
  length: number;
  /** Accent drawn along the route, px. */
  lit: number;
}

interface Section {
  data: BranchNavItem;
  index: number;
  li: HTMLLIElement;
  header: HTMLElement;
  group: HTMLElement | null;
  svg: SVGSVGElement | null;
  trunk: SVGPathElement | null;
  trunkLength: number;
  children: Child[];
  open: boolean;
  /** How far down the routes the lines are revealed (folding), px. */
  reveal: number;
  longest: number;
  fold: { p: number };
  tween: gsap.core.Tween | null;
}

const clean = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();
const slug = (text: string) =>
  clean(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Text of an element without its icon. */
const textOf = (el: Element) => {
  const copy = el.cloneNode(true) as Element;
  copy.querySelectorAll('.mk-icon, [aria-hidden="true"], svg').forEach((node) => node.remove());
  return clean(copy.textContent);
};
const iconOf = (el: Element) => (el as HTMLElement).dataset?.icon ?? (clean(el.querySelector('.mk-icon')?.textContent) || undefined);
const isOn = (el: Element | null | undefined, name: string) => !!el && el.hasAttribute(name) && el.getAttribute(name) !== 'false';
const disabledOf = (el: Element | null | undefined) => !!el && (el.getAttribute('aria-disabled') === 'true' || isOn(el, 'data-disabled') || el.hasAttribute('disabled'));

/** Items, open sections and active value read from a nested list. */
export function branchNavFromMarkup(list: Element): { items: BranchNavItem[]; open: number[]; active: string } {
  const items: BranchNavItem[] = [];
  const open: number[] = [];
  let active = '';
  const lis = [...list.children].filter((el) => el.tagName === 'LI');
  lis.forEach((li, index) => {
    const nested = [...li.children].find((el) => el.tagName === 'UL' || el.tagName === 'OL');
    const head = [...li.children].find((el) => el !== nested) ?? null;
    const label = head ? textOf(head) : clean([...li.childNodes].filter((node) => node.nodeType === 3).map((node) => node.textContent).join(' '));
    if (!nested) {
      const link = head?.matches('a, button') ? head : head?.querySelector('a, button') ?? head;
      const href = link?.getAttribute('href') ?? undefined;
      const value = (link as HTMLElement | null)?.dataset.value ?? (li as HTMLElement).dataset.value ?? href ?? slug(label);
      if (isOn(link, 'aria-current') || isOn(link, 'data-active') || isOn(li, 'data-active')) active = value;
      items.push({ label, value, href, disabled: disabledOf(link) || disabledOf(li) });
      return;
    }
    const children: BranchNavChild[] = [];
    for (const child of [...nested.children].filter((el) => el.tagName === 'LI')) {
      const link = child.querySelector('a, button') ?? child;
      const childLabel = textOf(link);
      const href = link.getAttribute('href') ?? undefined;
      const value = (link as HTMLElement).dataset.value ?? (child as HTMLElement).dataset.value ?? href ?? slug(childLabel);
      if (isOn(link, 'aria-current') || isOn(link, 'data-active') || isOn(child, 'data-active')) active = value;
      children.push({ value, label: childLabel, icon: iconOf(link) ?? iconOf(child), href, disabled: disabledOf(link) || disabledOf(child) });
    }
    if (isOn(li, 'data-open') || isOn(li, 'open') || head?.getAttribute('aria-expanded') === 'true') open.push(index);
    items.push({ label, children });
  });
  return { items, open, active };
}

const indexes = (value: unknown): number[] => {
  if (value === undefined || value === null || value === '') return [];
  const list = Array.isArray(value) ? value : String(value).split(',');
  return list.map((entry) => Number(String(entry).trim())).filter((n) => Number.isInteger(n) && n >= 0);
};

/** A length from a computed custom property (px, rem or em), or the fallback. */
const lengthOf = (raw: string, fallback: number, base: number) => {
  const text = raw.trim();
  const value = parseFloat(text);
  if (!Number.isFinite(value)) return fallback;
  if (text.endsWith('rem')) return value * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
  if (text.endsWith('em')) return value * base;
  return value;
};

export function createBranchNav(root: HTMLElement | null, options: BranchNavOptions = {}): BranchNavInstance {
  if (!root) {
    warnOnce('branch-nav: missing root');
    return inert<BranchNavInstance>({ select() {}, toggle() {}, update() {}, active: '', open: [] });
  }
  registerMotion();
  const scope = createScope();
  const id = `mk-branch-nav-${++sequence}`;
  const settings: BranchNavOptions = { ...options };
  const ms = (value: number | undefined, fallback: number) => Math.max(0, Number.isFinite(value) ? value! : fallback) / 1000;

  const effects = new Set<gsap.core.Animation>();
  const keep = <T extends gsap.core.Animation | null>(animation: T) => {
    if (!animation) return animation;
    effects.add(animation);
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
    return animation;
  };
  scope.add(() => {
    for (const effect of effects) effect.kill();
    effects.clear();
  });

  // ── Source: items, or a nested list already in the root ─────────────────
  let items = options.items;
  let markupOpen: number[] | null = null;
  let markupActive = '';
  const source = items ? null : root.querySelector<HTMLElement>(':scope > ul, :scope > ol');
  if (!items && source) {
    const parsed = branchNavFromMarkup(source);
    items = parsed.items;
    markupOpen = parsed.open.length ? parsed.open : null;
    markupActive = parsed.active;
    scope.attr(source, 'hidden', '');
  }
  const sectionsData = (Array.isArray(items) ? items : []).filter((item): item is BranchNavItem => !!item && typeof item.label === 'string');

  // ── Custom properties written for the options ──────────────────────────
  // Only what the engine wrote is undone, and only while it is still there: a value
  // someone else changed or removed meanwhile (a theme panel, devtools) is left alone.
  const originalVars = new Map<string, string>();
  const written = new Map<string, string>();
  const unwrite = (name: string) => {
    if (root.style.getPropertyValue(name).trim() === written.get(name)) {
      const original = originalVars.get(name);
      if (original) root.style.setProperty(name, original);
      else root.style.removeProperty(name);
    }
    written.delete(name);
  };
  const writeVars = () => {
    for (const key of Object.keys(VARS) as VisualKey[]) {
      const [name, unit] = VARS[key];
      const value = settings[key];
      const has = value !== undefined && value !== null && value !== '' && !(typeof value === 'number' && !Number.isFinite(value));
      if (!has) {
        if (written.has(name)) unwrite(name);
        continue;
      }
      if (!originalVars.has(name)) originalVars.set(name, root.style.getPropertyValue(name).trim());
      // A bare number (also as a string, from an attribute) takes the unit; anything else is CSS as written.
      const text = typeof value === 'number' || (unit && /^-?(\d+\.?\d*|\.\d+)$/.test(String(value).trim())) ? `${String(value).trim()}${unit}` : String(value).trim();
      root.style.setProperty(name, text);
      written.set(name, root.style.getPropertyValue(name).trim());
    }
  };
  scope.add(() => {
    for (const name of [...written.keys()]) unwrite(name);
    if (root.getAttribute('style') === '') root.removeAttribute('style');
  });
  writeVars();

  // ── Markup ───────────────────────────────────────────────────────────────
  if (root.tagName !== 'NAV' && !root.hasAttribute('role')) scope.attr(root, 'role', 'navigation');
  if (options.label) scope.attr(root, 'aria-label', options.label);
  else if (!root.hasAttribute('aria-label') && !root.hasAttribute('aria-labelledby')) scope.attr(root, 'aria-label', 'Navegación');

  const rail = document.createElement('span');
  rail.dataset.mkBranchRail = '';
  rail.setAttribute('aria-hidden', 'true');
  const marker = document.createElement('span');
  marker.dataset.mkBranchMarker = '';
  marker.setAttribute('aria-hidden', 'true');
  const list = document.createElement('ul');
  list.dataset.mkBranchList = '';
  root.append(rail, marker, list);
  let empty: HTMLElement | null = null;
  if (!sectionsData.length) {
    empty = document.createElement('p');
    empty.dataset.mkBranchEmpty = '';
    empty.textContent = options.emptyText ?? 'Sin secciones';
    root.append(empty);
    scope.attr(root, 'data-mk-empty', '');
  }
  scope.add(() => {
    rail.remove();
    marker.remove();
    list.remove();
    empty?.remove();
  });

  const svg = <K extends keyof SVGElementTagNameMap>(tag: K) => document.createElementNS(SVG_NS, tag);
  const labelSpan = (text: string) => {
    const span = document.createElement('span');
    span.dataset.mkBranchLabel = '';
    span.textContent = text;
    return span;
  };

  const sections: Section[] = [];
  const children: Child[] = [];
  sectionsData.forEach((data, index) => {
    const li = document.createElement('li');
    li.dataset.mkBranchSection = '';
    const kids = (data.children ?? []).filter((child): child is BranchNavChild => !!child && typeof child.value === 'string');
    const leaf = !kids.length;
    const asLink = leaf && !!data.href && !data.disabled;
    const header = document.createElement(asLink ? 'a' : 'button');
    header.dataset.mkBranchHeader = '';
    if (asLink) header.setAttribute('href', data.href!);
    else (header as HTMLButtonElement).type = 'button';
    header.append(labelSpan(data.label));
    if (leaf && data.disabled) header.setAttribute('aria-disabled', 'true');
    li.append(header);

    const section: Section = {
      data,
      index,
      li,
      header,
      group: null,
      svg: null,
      trunk: null,
      trunkLength: 0,
      children: [],
      open: false,
      reveal: 0,
      longest: 0,
      fold: { p: 0 },
      tween: null,
    };
    if (!leaf) {
      const chevron = svg('svg');
      chevron.setAttribute('viewBox', '0 0 24 24');
      chevron.setAttribute('aria-hidden', 'true');
      chevron.dataset.mkBranchChevron = '';
      const path = svg('path');
      path.setAttribute('d', CHEVRON);
      chevron.append(path);
      header.append(chevron);

      const group = document.createElement('div');
      group.dataset.mkBranchGroup = '';
      group.id = `${id}-${index}`;
      header.setAttribute('aria-controls', group.id);
      header.setAttribute('aria-expanded', 'false');
      const lines = svg('svg');
      lines.dataset.mkBranchLines = '';
      lines.setAttribute('aria-hidden', 'true');
      lines.setAttribute('focusable', 'false');
      const trunk = svg('path');
      trunk.dataset.mkBranchTrunk = '';
      lines.append(trunk);
      const ul = document.createElement('ul');
      ul.dataset.mkBranchChildren = '';
      const accents: SVGPathElement[] = [];
      kids.forEach((kid, i) => {
        const item = document.createElement('li');
        const linked = !!kid.href && !kid.disabled;
        const row = document.createElement(linked ? 'a' : 'button');
        row.dataset.mkBranchRow = '';
        row.dataset.value = kid.value;
        if (linked) row.setAttribute('href', kid.href!);
        else (row as HTMLButtonElement).type = 'button';
        if (kid.disabled) row.setAttribute('aria-disabled', 'true');
        let icon: HTMLElement | null = null;
        if (kid.icon) {
          icon = document.createElement('span');
          icon.dataset.mkBranchIcon = '';
          icon.setAttribute('aria-hidden', 'true');
          if (/^\s*<svg[\s>]/i.test(kid.icon)) icon.innerHTML = kid.icon;
          else {
            icon.className = 'mk-icon';
            icon.textContent = kid.icon;
          }
          row.append(icon);
        }
        row.append(labelSpan(kid.label));
        item.append(row);
        ul.append(item);
        const elbow = svg('path');
        elbow.dataset.mkBranchElbow = '';
        const accent = svg('path');
        accent.dataset.mkBranchAccent = '';
        lines.append(elbow);
        accents.push(accent);
        const child: Child = { data: kid, index: i, section, el: row, icon, elbow, accent, start: 0, elbowLength: 0, length: 0, lit: 0 };
        section.children.push(child);
        children.push(child);
      });
      lines.append(...accents);
      group.append(lines, ul);
      li.append(group);
      li.dataset.mkBranchFolds = '';
      Object.assign(section, { group, svg: lines, trunk });
    }
    list.append(li);
    sections.push(section);
  });

  const sectionOf = (el: Element | null) => (el ? sections.find((section) => section.header === el) : undefined);
  const childOf = (el: Element | null) => (el ? children.find((child) => child.el === el) : undefined);

  // ── Geometry: read from the custom properties the CSS lays out with ─────
  let geo: Geometry = { row: 36, indent: 40, trunk: 14, radius: 10 };
  const readGeometry = (): Geometry => {
    const style = getComputedStyle(root);
    const base = parseFloat(style.fontSize) || 16;
    const read = (name: string, fallback: number) => lengthOf(style.getPropertyValue(name), fallback, base);
    // The rows' real height first: on touch the CSS picks max(44px, row), which a computed custom property can't resolve.
    const measured = sections.find((section) => section.header.offsetHeight > 0)?.header.offsetHeight ?? 0;
    const row = Math.max(12, measured || read('--mk-bn-row', settings.rowHeight ?? 36));
    const indent = Math.max(12, read('--mk-bn-indent', settings.indent ?? 40));
    const trunk = Math.max(0, Math.min(indent - GAP - 2, read('--mk-bn-trunk', settings.trunk ?? 14)));
    const radius = Math.max(0, Math.min(read('--mk-bn-radius', settings.radius ?? 10), row / 2, indent - GAP - 2 - trunk));
    return { row, indent, trunk, radius };
  };

  const dash = (path: SVGPathElement | null, visible: number, total: number) => {
    if (!path) return;
    if (visible <= 0.01 || total <= 0) {
      path.style.visibility = 'hidden';
      return;
    }
    path.style.visibility = '';
    path.style.strokeDasharray = visible >= total - 0.01 ? '' : `${visible.toFixed(2)} ${(total + 2).toFixed(2)}`;
  };

  const draw = (section: Section | undefined) => {
    if (!section?.svg) return;
    const reveal = section.reveal;
    dash(section.trunk, Math.min(section.trunkLength, reveal), section.trunkLength);
    for (const child of section.children) {
      dash(child.elbow, Math.max(0, Math.min(child.elbowLength, reveal - child.start)), child.elbowLength);
      dash(child.accent, Math.min(child.lit, reveal), child.length);
    }
  };

  const shape = () => {
    const { row, indent, trunk: x, radius: r } = geo;
    const end = Math.max(x + r + 2, indent - GAP);
    const tail = end - x - r;
    for (const section of sections) {
      if (!section.svg || !section.children.length) continue;
      const count = section.children.length;
      section.svg.setAttribute('width', String(indent));
      section.svg.setAttribute('height', String(count * row));
      for (const child of section.children) {
        const cy = child.index * row + row / 2;
        const start = cy - r;
        const arc = r > 0 ? `A${r} ${r} 0 0 0 ${x + r} ${cy}` : `L${x} ${cy}`;
        child.start = start;
        child.elbowLength = (Math.PI * r) / 2 + tail;
        child.length = start + child.elbowLength;
        child.elbow.setAttribute('d', `M${x} ${start}${arc}H${end}`);
        child.accent.setAttribute('d', `M${x} 0V${start}${arc}H${end}`);
      }
      const last = section.children[count - 1]!;
      section.trunkLength = last.start;
      section.trunk!.setAttribute('d', `M${x} 0V${last.start}`);
      section.longest = last.length;
    }
  };

  // ── State ────────────────────────────────────────────────────────────────
  let active = '';
  let activeSection: Section | null = null;
  let head: { child: Child; v: number } | null = null;
  let travel: gsap.core.Tween | null = null;
  let glide: gsap.core.Tween | null = null;
  let markerY = 0;
  let markerShown = false;
  const animated = () => !reduced();

  const leafValue = (section: Section) => (section.group ? undefined : section.data.value ?? section.data.href ?? slug(section.data.label));
  const findChild = (value: string) => children.find((child) => child.data.value === value);
  const findLeaf = (value: string) => sections.find((section) => !section.group && leafValue(section) === value);

  const paintActive = () => {
    for (const child of children) {
      const on = child.data.value === active && activeSection === child.section;
      if (on) child.el.setAttribute('aria-current', child.el.tagName === 'A' ? 'page' : 'true');
      else child.el.removeAttribute('aria-current');
      child.el.toggleAttribute('data-mk-active', on);
    }
    for (const section of sections) {
      section.li.toggleAttribute('data-mk-current', section === activeSection);
      if (section.group) continue;
      const on = section === activeSection;
      if (on) section.header.setAttribute('aria-current', section.header.tagName === 'A' ? 'page' : 'true');
      else section.header.removeAttribute('aria-current');
      section.header.toggleAttribute('data-mk-active', on);
    }
  };

  // ── Rail marker ──────────────────────────────────────────────────────────
  const markerTarget = () => (activeSection ? activeSection.header.offsetTop + (activeSection.header.offsetHeight - marker.offsetHeight) / 2 : null);
  const setMarker = (y: number, stretch = 1) => {
    markerY = y;
    marker.style.transform = `translateY(${y.toFixed(2)}px)${stretch !== 1 ? ` scaleY(${stretch.toFixed(3)})` : ''}`;
  };
  const placeMarker = () => {
    if (glide) return; // a glide reads the live target every frame
    const target = markerTarget();
    if (target === null) {
      marker.style.opacity = '0';
      markerShown = false;
      return;
    }
    setMarker(target);
  };
  const moveMarker = (animate: boolean) => {
    glide?.kill();
    glide = null;
    const target = markerTarget();
    if (target === null) return placeMarker();
    if (!markerShown) {
      markerShown = true;
      setMarker(target);
      marker.style.opacity = '1';
      if (animate && animated()) {
        const grow = { s: 0 };
        glide = keep(
          gsap.to(grow, {
            s: 1,
            duration: 0.35,
            ease: EASE.pop,
            onUpdate: () => setMarker(markerTarget() ?? markerY, Math.max(0.001, grow.s)),
            onComplete: () => {
              glide = null;
              placeMarker();
            },
          }),
        );
      }
      return;
    }
    if (!animate || !animated() || Math.abs(target - markerY) < 0.5) return setMarker(target);
    const from = markerY;
    const proxy = { t: 0 };
    const tween: gsap.core.Tween = gsap.to(proxy, {
      t: 1,
      duration: Math.max(0.3, ms(settings.drawDuration, 400)),
      ease: EASE.swatch,
      onUpdate: () => {
        const to = markerTarget() ?? from;
        // Liquid: the marker stretches with the distance halfway through.
        const reach = Math.min(1.1, Math.abs(to - from) / 70);
        setMarker(from + (to - from) * proxy.t, 1 + reach * Math.sin(Math.PI * tween.progress()));
      },
      onComplete: () => {
        glide = null;
        placeMarker();
      },
    });
    glide = keep(tween);
  };

  // ── Accent travel ────────────────────────────────────────────────────────
  const arrive = (child: Child) => {
    if (!child.icon || !animated()) return;
    gsap.killTweensOf(child.icon);
    keep(
      gsap
        .timeline()
        .to(child.icon, { scale: 1.22, duration: 0.12, ease: 'power2.out' })
        .to(child.icon, { scale: 1, duration: 0.45, ease: EASE.click, clearProps: 'transform' }),
    );
  };

  const settleRoute = (target: Child | null) => {
    travel?.kill();
    travel = null;
    const touched = new Set<Section>();
    for (const child of children) {
      if (child.lit) touched.add(child.section);
      child.lit = 0;
    }
    if (target) {
      target.lit = target.length;
      touched.add(target.section);
    }
    head = target ? { child: target, v: target.length } : null;
    touched.forEach(draw);
  };

  const route = (target: Child | null, animate: boolean) => {
    const duration = ms(settings.drawDuration, 400);
    if (!animate || !animated() || duration === 0) return settleRoute(target);
    travel?.kill();
    travel = null;
    const from = head?.child ?? null;
    const v = head?.v ?? 0;
    // Everything but the head goes dark: only one route is lit at a time.
    for (const child of children) if (child !== from && child.lit) {
      child.lit = 0;
      draw(child.section);
    }
    let meet = 0;
    if (from && target && from === target) meet = v;
    else if (from && target && from.section === target.section) meet = Math.min(v, from.start, target.start);
    const back = from ? v - meet : 0;
    const forth = target ? target.length - meet : 0;
    if (back + forth < 0.5) return settleRoute(target);
    const proxy = { d: 0 };
    const touched = [...new Set([from?.section, target?.section].filter((s): s is Section => !!s))];
    travel = keep(
      gsap.to(proxy, {
        d: back + forth,
        duration,
        ease: EASE.inOut,
        onUpdate: () => {
          const d = proxy.d;
          if (from && d <= back) {
            from.lit = v - d;
            if (target && target !== from) target.lit = 0;
            head = { child: from, v: from.lit };
          } else {
            if (from && from !== target) from.lit = 0;
            if (target) {
              target.lit = Math.min(target.length, meet + d - back);
              head = { child: target, v: target.lit };
            } else head = null;
          }
          touched.forEach(draw);
        },
        onComplete: () => {
          travel = null;
          if (target) arrive(target);
        },
      }),
    );
  };

  // ── Folding ──────────────────────────────────────────────────────────────
  const restoreStyle = (el: HTMLElement, props: string[]) => {
    for (const prop of props) el.style.removeProperty(prop);
    if (el.getAttribute('style') === '') el.removeAttribute('style');
  };
  const ROW_PROPS = ['opacity', 'filter', 'transform', 'translate', 'scale'];

  const fold = (section: Section, open: boolean, animate: boolean) => {
    const group = section.group;
    if (!group) return;
    section.tween?.kill();
    section.tween = null;
    const rows = section.children.map((child) => child.el);
    const duration = ms(settings.foldDuration, 300);
    gsap.killTweensOf(rows, 'opacity,filter,x');
    if (!animate || !animated() || duration === 0) {
      section.fold.p = open ? 1 : 0;
      section.reveal = open ? Infinity : 0;
      group.hidden = !open;
      group.removeAttribute('inert');
      restoreStyle(group, ['height', 'overflow']);
      for (const row of rows) {
        restoreStyle(row, ROW_PROPS);
        delete (row as unknown as { _gsap?: unknown })._gsap;
      }
      draw(section);
      placeMarker();
      return;
    }
    const proxy = section.fold;
    const full = () => section.children.length * geo.row;
    group.hidden = false;
    group.toggleAttribute('inert', !open);
    group.style.overflow = 'hidden';
    group.style.height = `${(proxy.p * full()).toFixed(2)}px`;
    if (open) {
      for (const row of rows) if (!row.style.opacity) gsap.set(row, { opacity: 0, x: -6, filter: 'blur(6px)' });
      keep(gsap.to(rows, { opacity: 1, x: 0, filter: 'blur(0px)', duration: duration * 0.95, stagger: Math.min(0.04, duration / Math.max(1, rows.length) / 2), ease: 'power2.out', overwrite: 'auto', clearProps: 'opacity,filter,transform' }));
    } else {
      keep(gsap.to([...rows].reverse(), { opacity: 0, x: -4, filter: 'blur(6px)', duration: duration * 0.7, stagger: Math.min(0.025, duration / Math.max(1, rows.length) / 3), ease: 'power2.in', overwrite: 'auto' }));
    }
    section.tween = keep(
      gsap.to(proxy, {
        p: open ? 1 : 0,
        duration,
        ease: open ? EASE.signature : 'power2.inOut',
        onUpdate: () => {
          group.style.height = `${(proxy.p * full()).toFixed(2)}px`;
          section.reveal = proxy.p * section.longest;
          draw(section);
          placeMarker();
        },
        onComplete: () => {
          section.tween = null;
          restoreStyle(group, ['height', 'overflow']);
          group.hidden = !open;
          group.removeAttribute('inert');
          section.reveal = open ? Infinity : 0;
          draw(section);
          placeMarker();
        },
      }),
    );
  };

  const setOpen = (section: Section | undefined, open: boolean, animate: boolean, notify: boolean) => {
    if (!section?.group || section.open === open) return;
    section.open = open;
    section.header.setAttribute('aria-expanded', String(open));
    section.li.toggleAttribute('data-mk-open', open);
    if (!open && section.group.contains(document.activeElement)) section.header.focus({ preventScroll: true });
    fold(section, open, animate);
    if (!notify) return;
    settings.onToggle?.(section.index, open);
    root.dispatchEvent(new CustomEvent('mk:toggle', { bubbles: true, detail: { index: section.index, open } }));
  };

  const select = (value: string, notify: boolean, animate: boolean) => {
    if (scope.disposed) return;
    const child = findChild(value);
    const leaf = child ? undefined : findLeaf(value);
    if ((!child && !leaf) || (child ? child.data.disabled : leaf!.data.disabled)) return;
    const owner = child ? child.section : leaf!;
    if (value === active && owner === activeSection) return;
    const sectionChanged = owner !== activeSection;
    active = value;
    activeSection = owner;
    paintActive();
    if (child && !child.section.open) setOpen(child.section, true, animate, notify);
    route(child ?? null, animate);
    if (sectionChanged) moveMarker(animate);
    if (!notify) return;
    const data = child ? child.data : leaf!.data;
    settings.onSelect?.(value, data);
    root.dispatchEvent(new CustomEvent('mk:select', { bubbles: true, detail: { value, item: data } }));
  };

  /** A label cut by the width keeps its full text as a tooltip. */
  const markTruncated = () => {
    for (const el of [...sections.map((section) => section.header), ...children.map((child) => child.el)]) {
      const label = el.querySelector<HTMLElement>('[data-mk-branch-label]');
      if (!label) continue;
      if (label.scrollWidth > label.clientWidth + 1) el.title = label.textContent ?? '';
      else el.removeAttribute('title');
    }
  };

  // ── Start state ──────────────────────────────────────────────────────────
  geo = readGeometry();
  shape();
  const opened = new Set(indexes(options.defaultOpen ?? markupOpen ?? 0));
  for (const section of sections) {
    if (!section.group) continue;
    const open = opened.has(section.index);
    section.open = open;
    section.fold.p = open ? 1 : 0;
    section.reveal = open ? Infinity : 0;
    section.header.setAttribute('aria-expanded', String(open));
    section.li.toggleAttribute('data-mk-open', open);
    section.group.hidden = !open;
  }
  const firstOpen = sections.find((section) => section.open && section.children.some((child) => !child.data.disabled));
  const initial = options.defaultActive || markupActive || firstOpen?.children.find((child) => !child.data.disabled)?.data.value || '';
  if (initial) select(initial, false, false);
  for (const section of sections) draw(section);
  placeMarker();
  markTruncated();
  scope.attr(root, 'data-mk-ready', '');

  // ── Events ───────────────────────────────────────────────────────────────
  const rowOf = (target: EventTarget | null) => (target instanceof Element ? target.closest<HTMLElement>('[data-mk-branch-header], [data-mk-branch-row]') : null);
  const focusVisible = (el: Element) => {
    try {
      return el.matches(':focus-visible');
    } catch {
      return document.activeElement === el;
    }
  };
  const tint = (row: HTMLElement | null) => {
    const child = childOf(row);
    if (!child) return;
    child.elbow.toggleAttribute('data-mk-hover', child.el.matches(':hover') || focusVisible(child.el));
  };

  scope.on(list, 'click', (event) => {
    const row = rowOf(event.target);
    if (!row || !list.contains(row)) return;
    const section = sectionOf(row);
    if (section) {
      if (section.group) {
        press(row);
        setOpen(section, !section.open, true, true);
        return;
      }
      if (section.data.disabled) {
        event.preventDefault();
        shake(row, 3);
        return;
      }
      press(row);
      select(leafValue(section)!, true, true);
      return;
    }
    const child = childOf(row);
    if (!child) return;
    if (child.data.disabled) {
      event.preventDefault();
      shake(row, 3);
      return;
    }
    press(row);
    select(child.data.value, true, true);
  });

  const visibleRows = () => {
    const rows: HTMLElement[] = [];
    for (const section of sections) {
      rows.push(section.header);
      if (section.group && section.open) rows.push(...section.children.map((child) => child.el));
    }
    return rows;
  };
  scope.on(list, 'keydown', (event) => {
    const e = event as KeyboardEvent;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const row = rowOf(e.target);
    if (!row) return;
    const rows = visibleRows();
    const at = rows.indexOf(row);
    const section = sectionOf(row);
    const child = childOf(row);
    const focus = (el: HTMLElement | undefined) => el?.focus();
    switch (e.key) {
      case 'ArrowDown':
        focus(rows[Math.min(rows.length - 1, at + 1)]);
        break;
      case 'ArrowUp':
        focus(rows[Math.max(0, at - 1)]);
        break;
      case 'Home':
        focus(rows[0]);
        break;
      case 'End':
        focus(rows[rows.length - 1]);
        break;
      case 'ArrowRight':
        if (!section?.group) return;
        if (!section.open) setOpen(section, true, true, true);
        else focus(section.children[0]?.el);
        break;
      case 'ArrowLeft':
        if (section?.group && section.open) setOpen(section, false, true, true);
        else if (child) focus(child.section.header);
        else return;
        break;
      case ' ':
        // Buttons click on Space by themselves; links need it.
        if (row.tagName !== 'A') return;
        row.click();
        break;
      default:
        return;
    }
    e.preventDefault();
  });

  scope.on(list, 'pointerover', (event) => tint(rowOf(event.target)));
  scope.on(list, 'pointerout', (event) => {
    const row = rowOf(event.target);
    if (row && !(event.relatedTarget instanceof Node && row.contains(event.relatedTarget))) requestFrame(() => tint(row));
  });
  scope.on(list, 'focusin', (event) => tint(rowOf(event.target)));
  scope.on(list, 'focusout', (event) => {
    const row = rowOf(event.target);
    requestFrame(() => tint(row));
  });

  // ── Layout changes: options, custom properties, fonts, container ───────
  let pending: (() => void) | null = null;
  const relayout = () => {
    pending = null;
    if (scope.disposed) return;
    const next = readGeometry();
    if (next.row !== geo.row || next.indent !== geo.indent || next.trunk !== geo.trunk || next.radius !== geo.radius) {
      geo = next;
      shape();
      settleRoute(activeSection && head?.child.section === activeSection ? head.child : findChild(active) ?? null);
      for (const section of sections) {
        if (section.tween) continue;
        section.reveal = section.open ? Infinity : 0;
        draw(section);
      }
    }
    placeMarker();
    markTruncated();
  };
  const schedule = () => {
    if (!pending) pending = requestFrame(relayout);
  };
  scope.add(() => pending?.());
  if (typeof MutationObserver === 'function') scope.observe(new MutationObserver(schedule)).observe(root, { attributes: true, attributeFilter: ['style', 'class'] });
  if (typeof ResizeObserver === 'function') scope.observe(new ResizeObserver(schedule)).observe(root);

  return {
    select: (value, notify = false) => select(String(value), notify, true),
    toggle(index, open, notify = false) {
      const section = sections[index];
      if (!section?.group) return;
      setOpen(section, open ?? !section.open, true, notify);
    },
    update(next) {
      if (scope.disposed) return;
      for (const key of BRANCH_NAV_LIVE) if (key in next) (settings as Record<string, unknown>)[key] = next[key];
      writeVars();
      relayout();
    },
    get active() {
      return active;
    },
    get open() {
      return sections.filter((section) => section.group && section.open).map((section) => section.index);
    },
    destroy() {
      if (scope.disposed) return;
      travel?.kill();
      glide?.kill();
      for (const section of sections) section.tween?.kill();
      gsap.killTweensOf(children.map((child) => child.el));
      scope.dispose();
    },
  };
}
