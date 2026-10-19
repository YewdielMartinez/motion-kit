import { StrictMode, useRef } from 'react';
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { useDockPill, useDragRuler, useRotator } from '../src/react';
import { media } from './setup';

afterEach(() => { cleanup(); media.reduced = false; });

test('collection hooks keep the latest callbacks across renders', () => {
  media.reduced = true;
  const first = vi.fn();
  const second = vi.fn();
  function Demo({ onChange }: { onChange: (value: number) => void }) {
    const ruler = useRef<HTMLDivElement>(null);
    const rotator = useRef<HTMLDivElement>(null);
    const dock = useRef<HTMLElement>(null);
    useDragRuler(ruler, { onChange });
    const slides = useRotator(rotator, { autoplay: false, onChange });
    useDockPill(dock, { onSelect: onChange });
    return <><div ref={ruler} aria-label="Años" /><div ref={rotator}><p>A</p><p>B</p></div><nav ref={dock}><button data-mk-dock-item="">A</button><button data-mk-dock-item="">B</button></nav><button onClick={() => slides.current?.next()}>Next</button></>;
  }
  const { container, rerender } = render(<Demo onChange={first} />);
  rerender(<Demo onChange={second} />);
  act(() => {
    container.querySelector('[role="slider"]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    container.querySelectorAll<HTMLButtonElement>('button')[1]!.click();
    container.querySelectorAll<HTMLButtonElement>('button')[2]!.click();
  });
  expect(first).not.toHaveBeenCalled();
  expect(second).toHaveBeenCalledTimes(3);
});

test('StrictMode remount leaves one indicator and ruler track and removes them on unmount', () => {
  function Demo() {
    const ruler = useRef<HTMLDivElement>(null);
    const dock = useRef<HTMLElement>(null);
    useDragRuler(ruler);
    useDockPill(dock);
    return <><div ref={ruler} /><nav ref={dock}><button data-mk-dock-item="">A</button><button data-mk-dock-item="">B</button></nav></>;
  }
  const { container, unmount } = render(<StrictMode><Demo /></StrictMode>);
  expect(container.querySelectorAll('.mk-dock-pill__indicator')).toHaveLength(1);
  expect(container.querySelectorAll('.mk-drag-ruler__track')).toHaveLength(1);
  unmount();
  expect(container.childElementCount).toBe(0);
});
