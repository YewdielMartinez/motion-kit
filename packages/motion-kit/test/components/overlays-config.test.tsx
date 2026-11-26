import { useRef } from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { defineElements } from '../../src/elements';
import { createDialog, fillDialogLabels } from '../../src/components/dialog/engine';
import { Dialog } from '../../src/components/dialog/react';
import { createMenu } from '../../src/components/menu/engine';
import { Menu } from '../../src/components/menu/react';
import { createDrawer } from '../../src/components/drawer/engine';
import { Drawer } from '../../src/components/drawer/react';
import { ghostOf } from '../../src/motion/surface';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  media.reduced = false;
  vi.restoreAllMocks();
});

const css = (name: string) => readFileSync(resolve(__dirname, `../../src/components/${name}/${name}.css`), 'utf8');

describe('dialog configuration', () => {
  test('labels: filled over the defaults, applied to the close button and changed in place', () => {
    expect(fillDialogLabels({ close: 'Close', float: '' })).toEqual({ close: 'Close', float: 'Ventana flotante', dock: 'Volver a su sitio' });
    const host = mount('<dialog class="mk-dialog"><header data-mk-part="header"><h2 data-mk-part="title">T</h2><button data-mk-part="close"></button></header></dialog>');
    const dialog = host.querySelector('dialog')!;
    const instance = createDialog(dialog, { labels: { close: 'Close' } });
    const button = dialog.querySelector('[data-mk-part="close"]')!;
    expect(button.getAttribute('aria-label')).toBe('Close');
    instance.setLabels!({ close: 'Fermer' });
    expect(button.getAttribute('aria-label')).toBe('Fermer');
    instance.destroy();
    expect(button.hasAttribute('aria-label')).toBe(false);
  });

  test('<mk-dialog>: labels JSON and close-label, size and dividers change in place without closing it', () => {
    defineElements(['mk-dialog']);
    const host = mount('<mk-dialog id="a" heading="Ajustes" size="lg" labels=\'{"close":"Close"}\'><p>x</p></mk-dialog>');
    const element = host.querySelector('mk-dialog') as HTMLElement & { open(): void; isOpen: boolean; dialog: { setLabels?: unknown } | null };
    const dialog = element.querySelector('dialog')!;
    expect(dialog.classList.contains('mk-dialog--lg')).toBe(true);
    expect(dialog.querySelector('[data-mk-part="close"]')!.getAttribute('aria-label')).toBe('Close');
    element.open();
    const engine = element.dialog;
    element.setAttribute('size', 'sm');
    element.setAttribute('dividers', '');
    element.setAttribute('labels', '{"close":"Fermer"}');
    expect(element.querySelector('dialog')).toBe(dialog);
    expect(element.dialog).toBe(engine);
    expect(element.isOpen).toBe(true);
    expect(dialog.classList.contains('mk-dialog--lg')).toBe(false);
    expect(dialog.classList.contains('mk-dialog--sm')).toBe(true);
    expect(dialog.hasAttribute('data-mk-dividers')).toBe(true);
    expect(dialog.querySelector('[data-mk-part="close"]')!.getAttribute('aria-label')).toBe('Fermer');
    element.removeAttribute('dividers');
    expect(dialog.hasAttribute('data-mk-dividers')).toBe(false);
    element.remove();
  });

  test('<mk-dialog> close-label still names the button when there is no labels JSON', () => {
    defineElements(['mk-dialog']);
    const host = mount('<mk-dialog heading="Hola" close-label="Dismiss"><p>x</p></mk-dialog>');
    expect(host.querySelector('[data-mk-part="close"]')!.getAttribute('aria-label')).toBe('Dismiss');
  });

  test('React: labels reach Dialog.Close, a same-content object keeps the engine and new texts update it in place', () => {
    const seen: unknown[] = [];
    const view = render(
      <Dialog.Root labels={{ close: 'Close' }}>
        <Dialog.Content size="lg" dividers data-testid="d">
          <Dialog.Header>
            <Dialog.Title>T</Dialog.Title>
            <Dialog.Close />
          </Dialog.Header>
        </Dialog.Content>
      </Dialog.Root>,
    );
    const dialog = view.getByTestId('d') as HTMLDialogElement;
    expect(dialog.classList.contains('mk-dialog--lg')).toBe(true);
    expect(dialog.hasAttribute('data-mk-dividers')).toBe(true);
    const button = dialog.querySelector('[data-mk-part="close"]')!;
    expect(button.getAttribute('aria-label')).toBe('Close');
    const ready = dialog.hasAttribute('data-mk-ready');
    dialog.addEventListener('mk:closed', () => seen.push('rebuilt'));
    view.rerender(
      <Dialog.Root labels={{ close: 'Close' }}>
        <Dialog.Content size="lg" dividers data-testid="d">
          <Dialog.Header>
            <Dialog.Title>T</Dialog.Title>
            <Dialog.Close />
          </Dialog.Header>
        </Dialog.Content>
      </Dialog.Root>,
    );
    expect(dialog.hasAttribute('data-mk-ready')).toBe(ready);
    expect(seen).toEqual([]);
    view.rerender(
      <Dialog.Root labels={{ close: 'Fermer' }}>
        <Dialog.Content size="lg" dividers data-testid="d">
          <Dialog.Header>
            <Dialog.Title>T</Dialog.Title>
            <Dialog.Close />
          </Dialog.Header>
        </Dialog.Content>
      </Dialog.Root>,
    );
    expect(view.getByTestId('d')).toBe(dialog);
    expect(dialog.querySelector('[data-mk-part="close"]')!.getAttribute('aria-label')).toBe('Fermer');
  });

  test('the copy that folds back keeps the variables set on the surface and on its ancestors', () => {
    const host = mount('<section style="--mk-dialog-bg: rgb(1, 2, 3); --other: 1"><dialog class="mk-dialog" style="--mk-dialog-radius: 12px"><div data-mk-part="body">x</div></dialog></section>');
    const dialog = host.querySelector('dialog')!;
    dialog.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 100, bottom: 50, width: 100, height: 50, toJSON() {} }) as DOMRect;
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element: Element) => {
      const real = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, 'getPropertyValue')!.value as (name: string) => string;
      return {
        display: 'flex',
        flexDirection: 'column',
        getPropertyValue: (name: string) => {
          const own = (element as HTMLElement).style.getPropertyValue(name) || (element.parentElement as HTMLElement | null)?.style.getPropertyValue(name);
          return own || real.call((element as HTMLElement).style, name);
        },
      } as unknown as CSSStyleDeclaration;
    });
    const ghost = ghostOf(dialog)!;
    expect(ghost.style.getPropertyValue('--mk-dialog-bg')).toBe('rgb(1, 2, 3)');
    expect(ghost.style.getPropertyValue('--mk-dialog-radius')).toBe('12px');
    expect(ghost.style.getPropertyValue('--other')).toBe('');
  });

  test('stylesheet: the documented variables are read where used, with today\'s values as fallback', () => {
    const sheet = css('dialog');
    for (const [name, fallback] of [
      ['--mk-dialog-width', 'var(--mk-dialog-size, 400px)'],
      ['--mk-dialog-bg', 'var(--mk-surface-2)'],
      ['--mk-dialog-color', 'var(--mk-text)'],
      ['--mk-dialog-muted', 'var(--mk-muted)'],
      ['--mk-dialog-padding', '24px'],
      ['--mk-dialog-shadow', '0 24px 64px -16px rgb(0 0 0 / 0.35)'],
      ['--mk-dialog-radius', 'var(--mk-radius-dialog)'],
      ['--mk-dialog-title-size', 'var(--md-sys-typescale-headline-small-size)'],
      ['--mk-dialog-close-size', '40px'],
      ['--mk-dialog-backdrop-blur', '4px'],
      ['--mk-dialog-scrim-amount', '32%'],
      ['--mk-dialog-border', '0'],
      ['--mk-dialog-header-divider', '1px solid var(--mk-dialog-divider, var(--mk-outline-soft))'],
    ] as const) expect(sheet, name).toContain(`var(${name}, ${fallback})`);
    // Nothing is declared on the root rule any more: an ancestor's value must reach the surface.
    expect(sheet).not.toMatch(/^\s+--mk-dialog-(bg|radius|width|padding|shadow):/m);
    expect(sheet).toContain('--mk-dialog-max-height');
    expect(sheet).toContain('--mk-sheet-max-width, var(--mk-sheet-size, 720px)');
  });
});

describe('drawer configuration', () => {
  test('size classes on the element change in place and the React size/dividers/labels reach the panel', () => {
    defineElements(['mk-drawer']);
    const host = mount('<mk-drawer id="f" side="left" heading="Filtros" size="lg"><p>x</p></mk-drawer>');
    const element = host.querySelector('mk-drawer') as HTMLElement & { dialog: unknown };
    const dialog = element.querySelector('dialog')!;
    expect(dialog.classList.contains('mk-drawer--lg')).toBe(true);
    expect(dialog.classList.contains('mk-dialog--lg')).toBe(false);
    const engine = element.dialog;
    element.setAttribute('size', 'sm');
    expect(element.dialog).toBe(engine);
    expect(dialog.classList.contains('mk-drawer--sm')).toBe(true);
    expect(dialog.classList.contains('mk-drawer--lg')).toBe(false);
    element.remove();

    const view = render(
      <Drawer.Root labels={{ close: 'Close' }}>
        <Drawer.Content size="sm" dividers data-testid="p">
          <Drawer.Header>
            <Drawer.Title>T</Drawer.Title>
            <Drawer.Close />
          </Drawer.Header>
        </Drawer.Content>
      </Drawer.Root>,
    );
    const panel = view.getByTestId('p');
    expect(panel.classList.contains('mk-drawer--sm')).toBe(true);
    expect(panel.hasAttribute('data-mk-dividers')).toBe(true);
    expect(panel.querySelector('[data-mk-part="close"]')!.getAttribute('aria-label')).toBe('Close');
  });

  test('createDrawer forwards setLabels', () => {
    const host = mount('<dialog class="mk-dialog"><button data-mk-part="close"></button></dialog>');
    const drawer = createDrawer(host.querySelector('dialog'), { side: 'left', labels: { close: 'A' } });
    drawer.setLabels!({ close: 'B' });
    expect(host.querySelector('[data-mk-part="close"]')!.getAttribute('aria-label')).toBe('B');
    drawer.destroy();
  });

  test('stylesheet: width, inset, radius, background, shadow and scrim variables with their fallbacks', () => {
    const sheet = css('drawer');
    for (const text of [
      'var(--mk-drawer-width, var(--mk-drawer-size, 400px))',
      'var(--mk-drawer-inset, 8px)',
      'var(--mk-drawer-radius, var(--mk-dialog-radius, var(--mk-radius-dialog)))',
      'var(--mk-drawer-bg, var(--mk-dialog-bg, var(--mk-surface-2)))',
      'var(--mk-drawer-shadow, var(--mk-dialog-shadow,',
      'var(--mk-drawer-scrim, var(--mk-dialog-scrim,',
      '--mk-drawer-size: 320px',
      '--mk-drawer-size: 560px',
      'var(--mk-drawer-size-bottom, 640px)',
    ]) expect(sheet, text).toContain(text);
    expect(sheet).not.toMatch(/^\s+--mk-drawer-width:/m);
  });
});

describe('menu configuration', () => {
  test('<mk-menu>: density and label change in place, an open menu stays open', () => {
    defineElements(['mk-menu']);
    const host = mount('<mk-menu id="m" label="Opciones" density="compact"><button data-mk-item data-mk-value="a">A</button></mk-menu>');
    const element = host.querySelector('mk-menu') as HTMLElement & { menu: { element: HTMLElement } | null; open(): void; isOpen: boolean };
    const dialog = element.querySelector('dialog')!;
    expect(dialog.getAttribute('data-mk-density')).toBe('compact');
    element.open();
    const engine = element.menu;
    element.removeAttribute('density');
    element.setAttribute('label', 'Acciones');
    expect(element.menu).toBe(engine);
    expect(element.isOpen).toBe(true);
    expect(dialog.hasAttribute('data-mk-density')).toBe(false);
    expect(dialog.getAttribute('aria-label')).toBe('Acciones');
    element.setAttribute('density', 'compact');
    expect(dialog.getAttribute('data-mk-density')).toBe('compact');
    element.remove();
  });

  test('createMenu({ density }) sets the attribute and destroy() removes it', () => {
    const host = mount('<dialog class="mk-dialog mk-menu"><button data-mk-item>A</button></dialog>');
    const dialog = host.querySelector('dialog')!;
    const menu = createMenu(dialog, { density: 'compact' });
    expect(dialog.getAttribute('data-mk-density')).toBe('compact');
    menu.destroy();
    expect(dialog.hasAttribute('data-mk-density')).toBe(false);
  });

  test('React: Menu.Content density renders the attribute and a new value keeps the engine', () => {
    const view = render(
      <Menu.Root>
        <Menu.Content data-testid="m" density="compact">
          <Menu.Item value="a">A</Menu.Item>
        </Menu.Content>
      </Menu.Root>,
    );
    const dialog = view.getByTestId('m');
    expect(dialog.getAttribute('data-mk-density')).toBe('compact');
    view.rerender(
      <Menu.Root>
        <Menu.Content data-testid="m">
          <Menu.Item value="a">A</Menu.Item>
        </Menu.Content>
      </Menu.Root>,
    );
    expect(view.getByTestId('m')).toBe(dialog);
    expect(dialog.hasAttribute('data-mk-density')).toBe(false);
    expect(dialog.hasAttribute('data-mk-ready')).toBe(true);
  });

  test('stylesheet: the documented variables with today\'s fallbacks, none declared on the root rule', () => {
    const sheet = css('menu');
    for (const text of [
      'var(--mk-menu-bg, color-mix(in srgb, var(--mk-surface-3) 78%, transparent))',
      'var(--mk-menu-radius, 28px)',
      'var(--mk-menu-item-radius, 20px)',
      'var(--mk-menu-item-height, 48px)',
      'var(--mk-menu-item-padding, 16px)',
      'var(--mk-menu-item-gap, 12px)',
      'var(--mk-menu-min-width, 220px)',
      'var(--mk-menu-padding, 8px)',
      'var(--mk-menu-blur, 24px)',
      'var(--mk-menu-hover, color-mix(in srgb, var(--mk-text) 8%, transparent))',
      'var(--mk-menu-focus, var(--mk-accent))',
      'var(--mk-menu-icon, var(--mk-muted))',
      'var(--mk-menu-divider, var(--mk-outline-soft))',
      'var(--mk-menu-label-color, var(--mk-muted))',
      'var(--mk-menu-color, var(--mk-text))',
      'var(--mk-menu-shadow, 0 16px 48px -12px rgb(0 0 0 / 0.35))',
    ]) expect(sheet, text).toContain(text);
    expect(sheet).not.toMatch(/^\s+--mk-menu-(bg|radius|item-radius):/m);
    expect(sheet).toContain("[data-mk-density='compact']");
  });
});

describe('Menu.Root anchor (opened by code, no Trigger)', () => {
  test('grows from the anchor ref', () => {
    media.reduced = true;
    let origin: unknown;
    function App({ open }: { open: boolean }) {
      const button = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button ref={button} id="options">Opciones</button>
          <Menu.Root open={open} anchor={button} closeOnSelect={false}>
            <Menu.Content aria-label="Apariencia">
              <Menu.Item value="a">A</Menu.Item>
            </Menu.Content>
          </Menu.Root>
        </>
      );
    }
    const { container, rerender } = render(<App open={false} />);
    container.querySelector('dialog')!.addEventListener('mk:open', (event) => (origin = (event as CustomEvent).detail.origin));
    act(() => rerender(<App open />));
    expect(origin).toBe(container.querySelector('#options'));
    cleanup();
    media.reduced = false;
  });
});

describe('Dialog.Root onAfterClose', () => {
  test('runs when the close has finished, with the latest function', () => {
    media.reduced = true;
    const first = vi.fn();
    const latest = vi.fn();
    const view = (open: boolean, onAfterClose: () => void) => (
      <Dialog.Root open={open} onAfterClose={onAfterClose}>
        <Dialog.Content>
          <p>Hola</p>
        </Dialog.Content>
      </Dialog.Root>
    );
    const { rerender } = render(view(true, first));
    rerender(view(true, latest));
    act(() => rerender(view(false, latest)));
    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledTimes(1);
    cleanup();
    media.reduced = false;
  });
});
