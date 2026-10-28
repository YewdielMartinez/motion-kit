'use client';
import { useEffect, useId, useRef, useState, type HTMLAttributes } from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { createHoverCard } from '../hover-card/engine';
import { linkDomain, safeHref, safeImage, type LinkPreviewOptions } from './engine';

export interface LinkPreviewProps extends Omit<HTMLAttributes<HTMLElement>, 'title'>, LinkPreviewOptions {}

function Card({ url, title, description, image, imageAlt, siteName, target }: LinkPreviewOptions) {
  const id = useId();
  const href = safeHref(url);
  const domain = linkDomain(href);
  const source = safeImage(image);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [source]);
  const site = [siteName, domain].filter(Boolean).filter((value, i, all) => all.indexOf(value) === i).join(' · ');
  const content = (
    <>
      <span data-mk-part="media">
        <span data-mk-part="fallback" aria-hidden="true">
          {(siteName || domain || title || '?').trim().charAt(0).toUpperCase()}
        </span>
        {source && !failed ? <img data-mk-link-image="" src={source} alt={imageAlt ?? ''} loading="lazy" decoding="async" onError={() => setFailed(true)} /> : null}
      </span>
      <span data-mk-part="text">
        {site && (
          <span data-mk-part="meta">
            <span data-mk-part="favicon" aria-hidden="true">
              {(siteName || domain).trim().charAt(0).toUpperCase()}
            </span>
            <span data-mk-part="site">{site}</span>
          </span>
        )}
        <span data-mk-part="title" id={`${id}-title`}>
          {title || domain || href}
        </span>
        {description && (
          <span data-mk-part="description" id={`${id}-description`}>
            {description}
          </span>
        )}
      </span>
      <span data-mk-part="go" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 17L17 7M9 7h8v8" />
        </svg>
      </span>
    </>
  );
  const labelled = { 'aria-labelledby': `${id}-title`, 'aria-describedby': description ? `${id}-description` : undefined };
  return href ? (
    <a data-mk-link-card="" href={href} target={target} rel={target === '_blank' ? 'noopener noreferrer' : undefined} {...labelled}>
      {content}
    </a>
  ) : (
    <span data-mk-link-card="" {...labelled}>
      {content}
    </span>
  );
}

/**
 * <LinkPreview url="https://…" title="…" description="…" image="/thumb.jpg" siteName="Blog" />, or
 * variant="hover" for a link that previews the card on pointer, focus or tap. Metadata comes from the app.
 */
export function LinkPreview({ url, title, description, image, imageAlt, siteName, variant = 'card', label, target, openDelay, closeDelay, placement, onOpenChange, className, ...props }: LinkPreviewProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const change = useLatest(onOpenChange);
  const href = safeHref(url);
  const hover = variant === 'hover';
  useIsomorphicLayoutEffect(() => {
    if (!hover) return;
    const instance = createHoverCard(ref.current, { openDelay, closeDelay, placement, onOpenChange: (open) => change.current?.(open) });
    return () => instance.destroy();
  }, [hover, openDelay, closeDelay, placement]);
  const card = <Card url={url} title={title} description={description} image={image} imageAlt={imageAlt} siteName={siteName} target={target} />;
  if (!hover) {
    return (
      <div {...props} className={['mk-link-preview', className].filter(Boolean).join(' ')} data-mk-link-variant={variant === 'row' ? 'row' : 'card'}>
        {card}
      </div>
    );
  }
  const text = label || title || linkDomain(href) || href;
  return (
    <span {...props} ref={ref} className={['mk-link-preview mk-hover-card', className].filter(Boolean).join(' ')} data-mk-link-variant="hover">
      {href ? (
        <a data-mk-hover-trigger="" href={href} target={target} rel={target === '_blank' ? 'noopener noreferrer' : undefined}>
          {text}
        </a>
      ) : (
        <span data-mk-hover-trigger="" tabIndex={0}>
          {text}
        </span>
      )}
      <span data-mk-hover-panel="" role="region" aria-label={`Vista previa: ${title || linkDomain(href)}`} hidden>
        {card}
      </span>
    </span>
  );
}
