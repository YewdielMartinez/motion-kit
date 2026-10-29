import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { mount } from '../helpers';
import { media } from '../setup';
import { createTooltip } from '../../src/components/tooltip/engine';
import { Tooltip } from '../../src/components/tooltip/react';
import { createPopover } from '../../src/components/popover/engine';
import { Popover } from '../../src/components/popover/react';
import { createLoadingButton } from '../../src/components/loading-button/engine';
import { LoadingButton } from '../../src/components/loading-button/react';
import { createBreadcrumb } from '../../src/components/breadcrumb/engine';
import { Breadcrumb } from '../../src/components/breadcrumb/react';

beforeEach(() => {
  media.reduced = true;
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.body.innerHTML = '';
  media.reduced = false;
});

const host = (html: string) => mount(html).firstElementChild as HTMLElement;
/** Shown: in the top layer when the popover API exists, else not hidden. */
const visible = (element: HTMLElement) => (element.hasAttribute('popover') ? element.matches(':popover-open') : !element.hidden);

describe('tooltip', () => {
  test('describes its trigger; the title moves into the bubble', () => {
    const root = host('<span class="mk-tooltip"><button title="Copiar enlace">⧉</button></span>');
    const before = root.outerHTML;
    const tooltip = createTooltip(root);
    const button = root.querySelector('button')!;
    const bubble = document.getElementById(button.getAttribute('aria-describedby')!)!;
    expect(bubble.getAttribute('role')).toBe('tooltip');
    expect(bubble.textContent).toBe('Copiar enlace');
    expect(button.hasAttribute('title')).toBe(false);
    expect(visible(bubble)).toBe(false);
    tooltip.destroy();
    expect(root.outerHTML).toBe(before);
    expect(document.querySelector('[data-mk-tooltip-bubble]')).toBeNull();
  });

  test('hover waits the delay; keyboard focus shows at once; Escape hides', () => {
    vi.useFakeTimers();
    const root = host('<span><button>i</button></span>');
    const onOpenChange = vi.fn();
    const tooltip = createTooltip(root, { content: 'Ayuda', onOpenChange });
    const button = root.querySelector('button')!;
    fireEvent.pointerEnter(button, { pointerType: 'mouse' });
    vi.advanceTimersByTime(399);
    expect(tooltip.isOpen).toBe(false);
    vi.advanceTimersByTime(1);
    expect(tooltip.isOpen).toBe(true);
    fireEvent.pointerLeave(button, { pointerType: 'mouse' });
    vi.advanceTimersByTime(100);
    expect(tooltip.isOpen).toBe(false);
    fireEvent.keyDown(document, { key: 'Tab' });
    button.focus();
    expect(tooltip.isOpen).toBe(true);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(tooltip.isOpen).toBe(false);
    expect(onOpenChange.mock.calls.map((call) => call[0])).toEqual([true, false, true, false]);
  });

  test('a second tooltip right after the first shows without the delay (warm)', () => {
    vi.useFakeTimers();
    const a = host('<span><button>a</button></span>');
    const b = host('<span><button>b</button></span>');
    const first = createTooltip(a, { content: 'A' });
    const second = createTooltip(b, { content: 'B' });
    fireEvent.pointerEnter(a.querySelector('button')!, { pointerType: 'mouse' });
    vi.advanceTimersByTime(400);
    expect(first.isOpen).toBe(true);
    fireEvent.pointerLeave(a.querySelector('button')!, { pointerType: 'mouse' });
    fireEvent.pointerEnter(b.querySelector('button')!, { pointerType: 'mouse' });
    vi.advanceTimersByTime(0);
    expect(second.isOpen).toBe(true);
    expect(first.isOpen).toBe(false);
  });

  test('a plain element becomes focusable; setContent swaps the text; React', () => {
    const root = host('<span data-mk-tooltip-trigger>?</span>');
    const tooltip = createTooltip(root, { content: 'Uno' });
    expect(root.getAttribute('tabindex')).toBe('0');
    tooltip.setContent('Dos');
    expect(document.querySelector('[data-mk-tooltip-text]')!.textContent).toBe('Dos');
    tooltip.destroy();
    const view = render(<Tooltip content="Guardar"><button>💾</button></Tooltip>);
    view.rerender(<Tooltip content="Guardado"><button>💾</button></Tooltip>);
    expect(document.querySelector('[data-mk-tooltip-text]')!.textContent).toBe('Guardado');
  });
});

describe('popover', () => {
  test('authored content moves into an anchored dialog that opens from the trigger and returns focus', () => {
    const root = host('<div class="mk-popover"><button data-mk-popover-trigger>Filtros</button><div data-mk-popover-content><label>Estado <input></label><button data-mk-close>Listo</button></div></div>');
    const before = root.outerHTML;
    const onOpenChange = vi.fn();
    const popover = createPopover(root, { onOpenChange });
    const trigger = root.querySelector<HTMLButtonElement>('[data-mk-popover-trigger]')!;
    const dialog = root.querySelector('dialog')!;
    expect(dialog.classList.contains('mk-popover-panel')).toBe(true);
    expect(dialog.querySelector('[data-mk-popover-content]')).not.toBeNull();
    expect(trigger.getAttribute('aria-controls')).toBe(dialog.id);
    expect(dialog.getAttribute('aria-label')).toBe('Filtros');
    trigger.focus();
    trigger.click();
    expect(popover.isOpen).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    dialog.querySelector<HTMLButtonElement>('[data-mk-close]')!.click();
    expect(popover.isOpen).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(onOpenChange.mock.calls.map((call) => call[0])).toEqual([true, false]);
    popover.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('with motion its content flows in like a menu', () => {
    media.reduced = false;
    const root = host('<div><button data-mk-popover-trigger>Más</button><div data-mk-popover-content><p>Uno</p></div></div>');
    createPopover(root).open();
    expect(root.querySelector<HTMLElement>('[data-mk-popover-content]')!.style.opacity).toBe('0');
  });

  test('React: trigger and panel, controlled open', () => {
    const view = render(<Popover trigger={<button>Abrir</button>} open={false}><p>Hola</p></Popover>);
    expect(view.container.querySelector('dialog')!.hasAttribute('open')).toBe(false);
    view.rerender(<Popover trigger={<button>Abrir</button>} open><p>Hola</p></Popover>);
    expect(view.container.querySelector('dialog')!.hasAttribute('open')).toBe(true);
  });
});

describe('loading button', () => {
  test('run walks loading → success; aria-busy and a polite status', async () => {
    vi.useFakeTimers();
    const root = host('<button class="mk-loading-button">Guardar</button>');
    const states: string[] = [];
    let resolve!: () => void;
    const button = createLoadingButton(root, { resetAfter: 1000, onStateChange: (state) => states.push(state) });
    const done = button.run(() => new Promise<void>((r) => (resolve = r)));
    expect(root.getAttribute('data-mk-state')).toBe('loading');
    expect(root.getAttribute('aria-busy')).toBe('true');
    expect(root.getAttribute('aria-disabled')).toBe('true');
    expect(root.querySelector<HTMLElement>('[data-mk-loading-label]')!.hidden).toBe(true);
    expect(document.querySelector('[data-mk-loading-status]')!.textContent).toBe('Cargando…');
    resolve();
    expect(await done).toBe(true);
    expect(root.getAttribute('data-mk-state')).toBe('success');
    expect(root.querySelector('[data-mk-loading-icon] path')).not.toBeNull();
    vi.advanceTimersByTime(1000);
    expect(states).toEqual(['loading', 'success', 'idle']);
    expect(root.querySelector<HTMLElement>('[data-mk-loading-label]')!.hidden).toBe(false);
  });

  test('a rejected action ends in error; clicks are ignored while loading', async () => {
    const root = host('<div><button>Enviar</button></div>');
    const action = vi.fn(() => Promise.reject(new Error('no')));
    const instance = createLoadingButton(root, { action, labels: { error: 'No se pudo enviar' } });
    root.querySelector('button')!.click();
    root.querySelector('button')!.click();
    expect(action).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    await Promise.resolve();
    expect(instance.state).toBe('error');
    expect(document.querySelector('[data-mk-loading-status]')!.textContent).toBe('No se pudo enviar');
  });

  test('destroy restores the button; React keeps its children in a label', () => {
    const root = host('<button class="mk-loading-button"><b>Pagar</b> ahora</button>');
    const before = root.outerHTML;
    const instance = createLoadingButton(root);
    instance.setState('loading');
    instance.destroy();
    expect(root.outerHTML).toBe(before);
    const view = render(<LoadingButton state="success">Guardar</LoadingButton>);
    expect(view.container.querySelector('button')!.getAttribute('data-mk-state')).toBe('success');
  });
});

describe('breadcrumb', () => {
  const ITEMS = [
    { label: 'Inicio', href: '/' },
    { label: 'Proyectos', href: '/proyectos' },
    { label: 'Melon', href: '/proyectos/melon' },
    { label: 'Diseño', href: '/proyectos/melon/diseno' },
    { label: 'Paleta' },
  ];
  const labels = (root: Element) => [...root.querySelectorAll('[data-mk-crumb]')].map((li) => li.textContent);

  test('an ordered list in a nav; the last item is the current page', () => {
    const root = host('<div class="mk-breadcrumb"></div>');
    createBreadcrumb(root, { items: ITEMS });
    expect(root.querySelector('nav')!.getAttribute('aria-label')).toBe('Ruta de navegación');
    expect(labels(root)).toEqual(['Inicio', 'Proyectos', 'Melon', 'Diseño', 'Paleta']);
    expect(root.querySelector('[aria-current="page"]')!.textContent).toBe('Paleta');
    expect(root.querySelectorAll('a').length).toBe(4);
  });

  test('maxItems folds the middle into a button that opens it in place', () => {
    const root = host('<div></div>');
    createBreadcrumb(root, { items: ITEMS, maxItems: 3 });
    expect(labels(root)).toEqual(['Inicio', '…', 'Diseño', 'Paleta']);
    const more = root.querySelector<HTMLButtonElement>('[data-mk-crumb-more]')!;
    expect(more.getAttribute('aria-label')).toBe('Mostrar 2 niveles ocultos');
    more.click();
    expect(labels(root)).toEqual(['Inicio', 'Proyectos', 'Melon', 'Diseño', 'Paleta']);
    expect(document.activeElement!.textContent).toBe('Proyectos');
  });

  test('navigating emits a cancelable mk:navigate; setItems; authored links; destroy', () => {
    const root = host('<div><a href="/">Inicio</a><a href="/docs">Docs</a><span>API</span></div>');
    const before = root.outerHTML;
    const onNavigate = vi.fn();
    const crumbs = createBreadcrumb(root, { onNavigate });
    expect(labels(root)).toEqual(['Inicio', 'Docs', 'API']);
    root.addEventListener('mk:navigate', (event) => event.preventDefault());
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    root.querySelector('nav a[href="/docs"]')!.dispatchEvent(click);
    expect(onNavigate).toHaveBeenCalledWith({ label: 'Docs', href: '/docs' }, 1, click);
    expect(click.defaultPrevented).toBe(true);
    crumbs.setItems([{ label: 'Inicio', href: '/' }, { label: 'Docs' }]);
    expect(labels(root)).toEqual(['Inicio', 'Docs']);
    crumbs.destroy();
    expect(root.outerHTML).toBe(before);
  });

  test('React follows its items', () => {
    const view = render(<Breadcrumb items={ITEMS.slice(0, 2)} />);
    view.rerender(<Breadcrumb items={ITEMS.slice(0, 3)} />);
    expect(labels(view.container)).toEqual(['Inicio', 'Proyectos', 'Melon']);
  });
});
