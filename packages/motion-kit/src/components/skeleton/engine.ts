import type { gsap } from '../../core/gsap';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { blurIn } from '../../motion/micro';

/*
 * Skeleton: a decorative placeholder ([data-mk-skeleton-placeholder], made from
 * `shape` when absent) stands in for the real content ([data-mk-skeleton-content])
 * while loading. The root is aria-busy and a hidden status names what loads; the
 * placeholder is aria-hidden. Content the author hid stays hidden. Pulse and
 * shimmer are CSS; reduced motion keeps a still surface.
 */

export type SkeletonShape = 'text' | 'avatar' | 'image' | 'card';
export type SkeletonAnimation = 'pulse' | 'shimmer' | 'none';

export interface SkeletonOptions {
  loading?: boolean;
  animation?: SkeletonAnimation;
  /** Placeholder made when the markup has none. */
  shape?: SkeletonShape;
  /** Text lines of a generated text placeholder (default 3). */
  lines?: number;
  /** Announced while loading (default 'Cargando'). */
  label?: string;
}

export interface SkeletonInstance extends Instance {
  setLoading(loading: boolean): void;
  readonly loading: boolean;
}

/** Bones of each shape: block (image), circle (avatar), line (text). */
export function skeletonBones(shape: SkeletonShape, lines = 3): Array<'block' | 'circle' | 'line' | 'short'> {
  const count = Math.max(1, Math.round(lines) || 1);
  const text = Array.from({ length: count }, (_, i) => (i === count - 1 && count > 1 ? 'short' : 'line') as 'line' | 'short');
  if (shape === 'avatar') return ['circle', 'line', 'short'];
  if (shape === 'image') return ['block'];
  if (shape === 'card') return ['block', 'line', 'short'];
  return text;
}

export function createSkeleton(root: HTMLElement | null, options: SkeletonOptions = {}): SkeletonInstance {
  if (!root) return inert({ setLoading() {}, loading: false });
  const scope = createScope();
  const shape = options.shape ?? 'text';
  const animation = options.animation ?? 'pulse';
  let loading = options.loading ?? true;

  let placeholder = root.querySelector<HTMLElement>('[data-mk-skeleton-placeholder]');
  if (!placeholder) {
    const made = document.createElement('div');
    made.dataset.mkSkeletonPlaceholder = '';
    made.dataset.mkShape = shape;
    for (const bone of skeletonBones(shape, options.lines)) {
      const element = document.createElement('span');
      element.dataset.mkBone = bone;
      made.append(element);
    }
    root.prepend(made);
    scope.add(() => made.remove());
    placeholder = made;
  }
  const contents = [...root.querySelectorAll<HTMLElement>('[data-mk-skeleton-content]')];
  const authoredHidden = new Map(contents.map((content) => [content, content.hidden]));
  const status = document.createElement('span');
  status.className = 'mk-sr-only';
  status.dataset.mkSkeletonStatus = '';
  root.append(status);
  scope.add(() => status.remove());

  scope.attr(placeholder, 'aria-hidden', 'true');
  scope.attr(root, 'data-mk-shape', shape);
  scope.attr(root, 'data-mk-animation', animation);
  scope.attr(root, 'data-mk-ready', '');

  // The reveal animates the content's inline style: the authored one comes back on destroy.
  for (const content of contents) scope.attr(content, 'style', content.getAttribute('style'));
  let reveal: gsap.core.Animation | null = null;
  scope.add(() => reveal?.progress(1).kill());
  const render = () => {
    scope.attr(root, 'aria-busy', String(loading));
    scope.attr(placeholder!, 'hidden', loading ? null : '');
    for (const content of contents) scope.attr(content, 'hidden', loading || authoredHidden.get(content) ? '' : null);
    status.textContent = loading ? options.label ?? 'Cargando' : '';
  };
  render();

  return {
    setLoading(next) {
      if (scope.disposed || next === loading) return;
      loading = next;
      render();
      // Melonmind's list entrance (blur 16, y −20, 50 ms apart) for what was waiting.
      reveal?.progress(1).kill();
      if (!loading) reveal = blurIn(contents.filter((content) => !content.hidden), { stagger: 0.05 });
      root.dispatchEvent(new CustomEvent('mk:loading', { bubbles: true, detail: { loading } }));
    },
    get loading() {
      return loading;
    },
    destroy: () => scope.dispose(),
  };
}
