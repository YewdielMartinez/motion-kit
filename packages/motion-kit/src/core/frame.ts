/** requestAnimationFrame with a timer fallback (tests, old WebViews). Returns a cancel function. */
export function requestFrame(fn: (time: number) => void): () => void {
  if (typeof requestAnimationFrame === 'function') {
    const id = requestAnimationFrame(fn);
    return () => cancelAnimationFrame(id);
  }
  const id = setTimeout(() => fn(Date.now()), 16);
  return () => clearTimeout(id);
}

/** Resolves on the next frame, after the framework has painted a DOM change. */
export const nextFrame = () => new Promise<void>((resolve) => requestFrame(() => resolve()));
