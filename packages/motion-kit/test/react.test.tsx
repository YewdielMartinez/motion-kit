import { useRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import {
  AnimatedNumber,
  Dialog,
  FlipGroup,
  Menu,
  SlotText,
  ThemePicker,
  ThemeProvider,
  Toaster,
  toast,
  useCurvedCarousel,
  useRadialMenu,
  useTheme,
  useWords,
} from '../src/react';
import { media } from './setup';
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

describe('react components', () => {
  test('SlotText renders the text for the server and rolls to a new one', () => {
    media.reduced = true;
    const { container, rerender, unmount } = render(<SlotText text="Hola" />);
    const faces = () => [...container.querySelectorAll('.mk-slot__face')].map((face) => face.textContent).join('');
    expect(container.querySelector('.mk-sr-only')!.textContent).toBe('Hola');
    expect(faces()).toBe('Hola');
    rerender(<SlotText text="Adiós" />);
    expect(container.querySelector('.mk-sr-only')!.textContent).toBe('Adiós');
    expect(faces()).toBe('Adiós');
    expect(() => unmount()).not.toThrow();
    media.reduced = false;
  });

  test('AnimatedNumber shows the value (reduced jumps)', () => {
    media.reduced = true;
    const { container, rerender } = render(<AnimatedNumber value={3} />);
    expect(container.textContent).toBe('3');
    rerender(<AnimatedNumber value={7} format={(n) => `${Math.round(n)} tareas`} />);
    expect(container.textContent).toBe('7 tareas');
    media.reduced = false;
  });

  test('FlipGroup measures before a reorder and reflows after it', () => {
    function List({ ids }: { ids: string[] }) {
      const ref = useRef<HTMLUListElement>(null);
      return (
        <FlipGroup root={ref} signature={ids.join()}>
          <ul ref={ref}>
            {ids.map((id) => (
              <li key={id} data-flip-id={id}>
                {id}
              </li>
            ))}
          </ul>
        </FlipGroup>
      );
    }
    const { container, rerender, unmount } = render(<List ids={['a', 'b']} />);
    rerender(<List ids={['b', 'a']} />);
    expect(container.textContent).toBe('ba');
    expect(() => unmount()).not.toThrow();
  });

  test('ThemeProvider applies the theme and ThemePicker changes it', () => {
    localStorage.clear();
    let theme: ReturnType<typeof useTheme> | null = null;
    function Probe() {
      theme = useTheme();
      return null;
    }
    const { container, unmount } = render(
      <ThemeProvider defaultTheme="oled">
        <Probe />
        <ThemePicker />
      </ThemeProvider>,
    );
    expect(document.documentElement.dataset.mkTheme).toBe('oled');
    expect(container.querySelectorAll('[data-mk-swatch]')).toHaveLength(10);
    act(() => container.querySelector<HTMLElement>('[data-mk-swatch="purple"]')!.click());
    expect(theme!.id).toBe('purple');
    unmount();
    expect(container.querySelectorAll('[data-mk-swatch]')).toHaveLength(0);
  });
});

describe('react surfaces', () => {
  test('Dialog: Trigger opens from its button, Close and Escape close, onOpenChange follows', () => {
    media.reduced = true;
    const changes: boolean[] = [];
    const { container, unmount } = render(
      <Dialog.Root onOpenChange={(open) => changes.push(open)}>
        <Dialog.Trigger>Crear</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Crear proyecto</Dialog.Title>
            <Dialog.Close />
          </Dialog.Header>
          <Dialog.Body>
            <input name="nombre" />
          </Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>,
    );
    const dialog = container.querySelector('dialog')!;
    const trigger = container.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')!;
    act(() => trigger.click());
    expect(dialog.open).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBe(container.querySelector('[data-mk-part="title"]')!.id);
    act(() => container.querySelector<HTMLElement>('[data-mk-part="close"]')!.click());
    expect(dialog.open).toBe(false);
    act(() => trigger.click());
    act(() => {
      dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    });
    expect(dialog.open).toBe(false);
    expect(changes).toEqual([true, false, true, false]);
    unmount();
    media.reduced = false;
  });

  test('Dialog: controlled open', () => {
    media.reduced = true;
    function Controlled({ open }: { open: boolean }) {
      return (
        <Dialog.Root open={open}>
          <Dialog.Content>
            <Dialog.Body>hola</Dialog.Body>
          </Dialog.Content>
        </Dialog.Root>
      );
    }
    const { container, rerender } = render(<Controlled open={false} />);
    expect(container.querySelector('dialog')!.open).toBe(false);
    rerender(<Controlled open />);
    expect(container.querySelector('dialog')!.open).toBe(true);
    rerender(<Controlled open={false} />);
    expect(container.querySelector('dialog')!.open).toBe(false);
    media.reduced = false;
  });

  test('Menu: opens, selects and closes', () => {
    media.reduced = true;
    const onSelect = vi.fn();
    const { container } = render(
      <Menu.Root onSelect={onSelect}>
        <Menu.Trigger>⋮</Menu.Trigger>
        <Menu.Content aria-label="Opciones">
          <Menu.Item value="a">Apariencia</Menu.Item>
          <Menu.Separator />
          <Menu.Item value="b">Ajustes</Menu.Item>
        </Menu.Content>
      </Menu.Root>,
    );
    const dialog = container.querySelector('dialog')!;
    act(() => container.querySelector<HTMLElement>('button[aria-haspopup="menu"]')!.click());
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('role')).toBe('menu');
    act(() => container.querySelectorAll<HTMLElement>('[data-mk-item]')[1]!.click());
    expect(onSelect).toHaveBeenCalledWith('b', expect.any(HTMLElement));
    expect(dialog.open).toBe(false);
    media.reduced = false;
  });

  test('Toaster renders toast() and cleans up', () => {
    media.reduced = true;
    toast.clear();
    const { container, unmount } = render(<Toaster labels={{ dismiss: 'Quitar' }} />);
    act(() => {
      toast('Guardado');
    });
    expect(container.querySelector('.mk-toast__message')!.textContent).toBe('Guardado');
    unmount();
    toast.clear();
    media.reduced = false;
  });
});
