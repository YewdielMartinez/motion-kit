import { useRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { useCurvedCarousel, useRadialMenu, useWords } from '../src/react';
import type { CurvedCarouselInstance } from '../src';

afterEach(() => cleanup());

function Words() {
  const ref = useRef<HTMLHeadingElement>(null);
  useWords(ref, { trigger: 'manual' });
  return <h2 ref={ref}>Hello world</h2>;
}

describe('react hooks', () => {
  test('create on mount and destroy on unmount', () => {
    const { container, unmount } = render(<Words />);
    const heading = container.querySelector('h2')!;
    expect(heading.hasAttribute('data-mk-ready')).toBe(true);
    unmount();
    expect(heading.hasAttribute('data-mk-ready')).toBe(false);
  });

  test('expose controls and call the latest callback', () => {
    let api: { current: CurvedCarouselInstance | null } | null = null;
    const first = vi.fn();
    const second = vi.fn();

    function Carousel({ onSelect }: { onSelect: (i: number) => void }) {
      const ref = useRef<HTMLDivElement>(null);
      api = useCurvedCarousel(ref, { onSelect });
      return (
        <div ref={ref}>
          <button data-mk-slide>A</button>
          <button data-mk-slide>B</button>
        </div>
      );
    }

    const { container, rerender } = render(<Carousel onSelect={first} />);
    expect(api!.current).not.toBeNull();
    rerender(<Carousel onSelect={second} />);
    act(() => container.querySelectorAll<HTMLElement>('[data-mk-slide]')[1]!.click());
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith(1, expect.any(HTMLElement));
  });

  test('radial menu toggles through the instance', () => {
    let api: { current: { toggle(): void; isOpen: boolean } | null } | null = null;
    function Menu() {
      const ref = useRef<HTMLDivElement>(null);
      api = useRadialMenu(ref);
      return (
        <div ref={ref}>
          <button data-mk-toggle>o</button>
          <button data-mk-item>1</button>
        </div>
      );
    }
    render(<Menu />);
    act(() => api!.current!.toggle());
    expect(api!.current!.isOpen).toBe(true);
  });
});
