/*
 * IntersectionObserver helpers. Chromium only reports an entry as intersecting
 * once it crosses the first threshold; Firefox and Safari report the first
 * visible pixel. Entrances check the share themselves so they start at the same
 * point everywhere.
 */

/** Thresholds that keep reporting while a block moves through the screen (and `threshold` itself). */
export function thresholds(threshold: number): number[] {
  const steps = Array.from({ length: 11 }, (_, i) => i / 10);
  return [...new Set([...steps, threshold])].sort((a, b) => a - b);
}

/** `threshold` of the target shows — or, for a target taller than the screen, that share of the screen. */
export function shows(entry: IntersectionObserverEntry, threshold: number): boolean {
  if (!entry.isIntersecting) return false;
  if (entry.intersectionRatio >= threshold) return true;
  return entry.rootBounds ? entry.intersectionRect.height >= entry.rootBounds.height * threshold : false;
}
