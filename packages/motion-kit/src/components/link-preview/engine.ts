import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { createHoverCard, type HoverCardInstance, type HoverCardOptions } from '../hover-card/engine';

/*
 * Link preview: a resource card (thumbnail or domain initial, site, title,
 * description) around a real link, or a link that previews that card in a
 * hover card (pointer, focus, tap). The app supplies the metadata; nothing is
 * fetched. Links accept http(s) and relative URLs only; strings are text; a
 * thumbnail that fails to load gives way to the domain initial.
 * Made into an empty root; with authored markup ([data-mk-link-card],
 * img[data-mk-link-image], [data-mk-hover-trigger]) only the behaviour is added.
 */

/** card: image on top (default); row: thumbnail beside the text; hover: a link that previews the card. */
export type LinkPreviewVariant = 'card' | 'row' | 'hover';

/** The arrow of the card's go button (decorative). */
const GO_ICON =
  '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M9 7h8v8"/></svg>';

export interface LinkPreviewOptions extends Pick<HoverCardOptions, 'openDelay' | 'closeDelay' | 'placement' | 'onOpenChange'> {
  url?: string;
  title?: string;
  description?: string;
  /** Thumbnail URL (http(s), relative, data:image or blob). */
  image?: string;
  imageAlt?: string;
  siteName?: string;
  variant?: LinkPreviewVariant;
  /** Text of the hover variant's link (default: the title). */
  label?: string;
  /** '_blank' opens a new tab (with rel="noopener noreferrer"). */
  target?: string;
}

export interface LinkPreviewInstance extends Instance {
  /** The link actually used (null when the URL was refused). */
  readonly href: string | null;
  readonly hoverCard: HoverCardInstance | null;
}

// Browsers drop tabs/newlines inside URLs ("java\nscript:"): check what they will see.
const squash = (url: string) => url.replace(/[\u0000- \u007f]+/g, '');
const schemeOf = (url: string) => /^([a-z][a-z\d+.-]*):/i.exec(squash(url))?.[1]?.toLowerCase() ?? null;

/** http(s) or relative links; anything else (javascript:, data:, vbscript:…) is null. */
export function safeHref(url: string | null | undefined): string | null {
  if (typeof url !== 'string' || !url.trim()) return null;
  const scheme = schemeOf(url.trim());
  return scheme === null || scheme === 'http' || scheme === 'https' ? url.trim() : null;
}

/** Image sources: http(s), relative, blob: and data:image/… */
export function safeImage(url: string | null | undefined): string | null {
  if (typeof url !== 'string' || !url.trim()) return null;
  const value = url.trim();
  const scheme = schemeOf(value);
  if (scheme === null || scheme === 'http' || scheme === 'https' || scheme === 'blob') return value;
  return scheme === 'data' && /^data:image\//i.test(squash(value)) ? value : null;
}

/** Host without www. of an absolute link; relative links have none (same on server and client). */
export function linkDomain(href: string | null) {
  if (!href) return '';
  try {
    return new URL(href.startsWith('//') ? `https:${href}` : href).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

let sequence = 0;

const part = (tag: string, name: string, text?: string) => {
  const element = document.createElement(tag);
  element.dataset.mkPart = name;
  if (text !== undefined) element.textContent = text;
  return element;
};

/** The card markup (also used by the hover panel). Text only; the href is already safe. */
function buildCard(options: LinkPreviewOptions, href: string | null) {
  const domain = linkDomain(href);
  // Spans (not divs): the hover variant lives inside running text.
  const card = document.createElement(href ? 'a' : 'span');
  card.dataset.mkLinkCard = '';
  if (href) {
    card.setAttribute('href', href);
    if (options.target) {
      card.setAttribute('target', options.target);
      if (options.target === '_blank') card.setAttribute('rel', 'noopener noreferrer');
    }
  }
  const id = `mk-link-${++sequence}`;
  const media = part('span', 'media');
  const fallback = part('span', 'fallback', (options.siteName || domain || options.title || '?').trim().charAt(0).toUpperCase());
  fallback.setAttribute('aria-hidden', 'true');
  media.append(fallback);
  const image = safeImage(options.image);
  if (image) {
    const img = document.createElement('img');
    img.dataset.mkLinkImage = '';
    img.alt = options.imageAlt ?? '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.src = image;
    media.append(img);
  }
  const text = part('span', 'text');
  const site = [options.siteName, domain].filter(Boolean).filter((value, i, all) => all.indexOf(value) === i).join(' · ');
  if (site) {
    const meta = part('span', 'meta');
    const favicon = part('span', 'favicon', (options.siteName || domain).trim().charAt(0).toUpperCase());
    favicon.setAttribute('aria-hidden', 'true');
    meta.append(favicon, part('span', 'site', site));
    text.append(meta);
  }
  const title = part('span', 'title', options.title || domain || href || '');
  title.id = `${id}-title`;
  text.append(title);
  if (options.description) {
    const description = part('span', 'description', options.description);
    description.id = `${id}-description`;
    text.append(description);
    card.setAttribute('aria-describedby', description.id);
  }
  card.setAttribute('aria-labelledby', title.id);
  const go = part('span', 'go');
  go.setAttribute('aria-hidden', 'true');
  go.innerHTML = GO_ICON;
  card.append(media, text, go);
  return card;
}

export function createLinkPreview(root: HTMLElement | null, options: LinkPreviewOptions = {}): LinkPreviewInstance {
  if (!root) return inert({ href: null, hoverCard: null });
  const scope = createScope();
  const variant: LinkPreviewVariant = options.variant === 'hover' || options.variant === 'row' ? options.variant : 'card';
  const href = safeHref(options.url);
  const authored = root.querySelector('[data-mk-link-card], [data-mk-hover-trigger]');
  const made: Node[] = [];
  if (!authored) {
    const card = buildCard(options, href);
    if (variant === 'hover') {
      const trigger = document.createElement(href ? 'a' : 'span');
      trigger.dataset.mkHoverTrigger = '';
      if (href) trigger.setAttribute('href', href);
      else trigger.tabIndex = 0;
      if (href && options.target) {
        trigger.setAttribute('target', options.target);
        if (options.target === '_blank') trigger.setAttribute('rel', 'noopener noreferrer');
      }
      trigger.textContent = options.label || options.title || linkDomain(href) || href || '';
      const panel = document.createElement('span');
      panel.dataset.mkHoverPanel = '';
      panel.setAttribute('role', 'region');
      panel.setAttribute('aria-label', `Vista previa: ${options.title || linkDomain(href)}`);
      panel.hidden = true;
      panel.append(card);
      made.push(trigger, panel);
    } else made.push(card);
    root.append(...made);
    scope.add(() => made.forEach((node) => node.parentNode?.removeChild(node)));
  }
  scope.attr(root, 'data-mk-link-variant', variant);
  if (variant === 'hover' && !root.classList.contains('mk-hover-card')) {
    scope.attr(root, 'class', root.getAttribute('class'));
    root.classList.add('mk-hover-card');
  }
  scope.attr(root, 'data-mk-ready', '');

  // A thumbnail that fails gives way to the initial (listeners go with destroy).
  for (const img of root.querySelectorAll<HTMLImageElement>('img[data-mk-link-image]')) {
    const failed = () => {
      scope.attr(img, 'hidden', '');
      scope.attr(root, 'data-mk-image', 'error');
    };
    scope.on(img, 'error', failed);
  }

  const hoverCard = root.querySelector('[data-mk-hover-trigger]') ? createHoverCard(root, options) : null;
  if (hoverCard) scope.add(() => hoverCard.destroy());

  return {
    get href() {
      return href ?? root.querySelector<HTMLAnchorElement>('a[data-mk-link-card], a[data-mk-hover-trigger]')?.getAttribute('href') ?? null;
    },
    hoverCard,
    destroy: () => scope.dispose(),
  };
}
