import { afterEach, describe, expect, test, vi } from 'vitest';
import { clean, cleanLoose, mount } from '../helpers';
import { media } from '../setup';
import { createDialog, gsap } from '../../src';
import { defineElements } from '../../src/elements';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
  vi.restoreAllMocks();
});

const markup = `<button id="opener" data-mk-open="crear">Crear</button>
<dialog class="mk-dialog" id="crear">
  <header data-mk-part="header"><h2 data-mk-part="title">Crear proyecto</h2><button data-mk-part="close"></button></header>
  <div data-mk-part="body"><input name="nombre"></div>
  <div data-mk-part="footer"><button data-mk-close>Cancelar</button></div>
</dialog>`;

function setup(options = {}) {
  media.reduced = true;
  const host = mount(markup);
  const dialog = host.querySelector('dialog')!;
  const opener = host.querySelector<HTMLButtonElement>('#opener')!;
  const instance = createDialog(dialog, options);
  return { host, dialog, opener, instance };
}

describe('dialog engine', () => {
  test('opens from its trigger, focuses the first field and names itself by the title', () => {
    const { dialog, opener, instance } = setup();
    const onOpen = vi.fn();
    dialog.addEventListener('mk:open', (event) => onOpen((event as CustomEvent).detail.origin));
    opener.click();
    expect(instance.isOpen).toBe(true);
    expect(dialog.open).toBe(true);
    expect(onOpen).toHaveBeenCalledWith(opener);
    expect(document.activeElement).toBe(dialog.querySelector('input'));
    const title = dialog.querySelector('[data-mk-part="title"]')!;
    expect(dialog.getAttribute('aria-labelledby')).toBe(title.id);
    expect(dialog.querySelector('[data-mk-part="close"]')!.getAttribute('aria-label')).toBe('Cerrar');
    instance.destroy();
  });

  test('close: cancelable mk:close, then mk:closed and focus back on the opener', () => {
    const { dialog, opener, instance } = setup();
    const closed = vi.fn();
    dialog.addEventListener('mk:closed', closed);
    instance.open(opener);
    const keep = (event: Event) => event.preventDefault();
    dialog.addEventListener('mk:close', keep);
    instance.close();
    expect(instance.isOpen).toBe(true);
    dialog.removeEventListener('mk:close', keep);
    instance.close();
    expect(instance.isOpen).toBe(false);
    expect(dialog.open).toBe(false);
    expect(closed).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(opener);
    instance.destroy();
  });

  test('Escape, the close part, [data-mk-close] and the backdrop close it', () => {
    const onClose = vi.fn();
    const { dialog, instance } = setup({ onClose });
    instance.open();
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(instance.isOpen).toBe(false);
    instance.open();
    dialog.querySelector<HTMLElement>('[data-mk-part="close"]')!.click();
    expect(instance.isOpen).toBe(false);
    instance.open();
    dialog.querySelector<HTMLElement>('[data-mk-close]')!.click();
    expect(instance.isOpen).toBe(false);
    instance.open();
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: -10, clientY: -10 }));
    expect(instance.isOpen).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(4);
    instance.destroy();
  });

  test('closeOnBackdrop false keeps it open; a native close is followed', () => {
    const { dialog, instance } = setup({ closeOnBackdrop: false });
    instance.open();
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: -10, clientY: -10 }));
    expect(instance.isOpen).toBe(true);
    dialog.close();
    expect(instance.isOpen).toBe(false);
    instance.destroy();
  });

  for (const reduced of [true, false]) {
    test(`destroy() closes and leaves the markup as it was${reduced ? ' (reduced)' : ''}`, () => {
      media.reduced = reduced;
      const host = mount(markup);
      const normalize = reduced ? clean : cleanLoose;
      const before = normalize(host.innerHTML);
      const dialog = host.querySelector('dialog')!;
      const instance = createDialog(dialog, { float: 'demo', placement: 'anchor', backdrop: false });
      expect(dialog.querySelectorAll('.mk-float-corner')).toHaveLength(4);
      instance.open(host.querySelector<HTMLElement>('#opener'));
      instance.destroy();
      instance.destroy();
      expect(dialog.open).toBe(false);
      expect(normalize(host.innerHTML)).toBe(before);
    });
  }
});

describe('<mk-dialog>', () => {
  test('builds header and body from heading, opens from its trigger and unwraps on removal', () => {
    media.reduced = true;
    defineElements(['mk-dialog']);
    const host = mount(
      '<button data-mk-open="nuevo">Nuevo</button><mk-dialog id="nuevo" heading="Nuevo" float="nuevo"><p>contenido</p></mk-dialog>',
    );
    const element = host.querySelector('mk-dialog') as HTMLElement & { isOpen: boolean; close(): void };
    const dialog = element.querySelector('dialog.mk-dialog')!;
    expect(dialog.querySelector('[data-mk-part="title"]')!.textContent).toBe('Nuevo');
    expect(dialog.querySelector('[data-mk-part="handle"]')).not.toBeNull();
    expect(dialog.querySelector('[data-mk-part="body"] p')!.textContent).toBe('contenido');
    host.querySelector('button')!.click();
    expect(element.isOpen).toBe(true);
    element.close();
    expect(element.isOpen).toBe(false);
    element.remove();
    expect(element.innerHTML).toBe('<p>contenido</p>');
  });
});

describe('dialog sheet', () => {
  const sheetMarkup = `<main data-mk-underlay style="color: red">página</main>
<dialog class="mk-dialog" id="hoja"><div data-mk-part="body"><input aria-label="Nombre"></div></dialog>`;

  test('rises from below, pushes [data-mk-underlay] back, locks the page scroll and gives everything back', () => {
    const host = mount(sheetMarkup);
    const dialog = host.querySelector('dialog')!;
    const main = host.querySelector('main')!;
    const sheet = createDialog(dialog, { variant: 'sheet' });
    expect(dialog.getAttribute('data-mk-variant')).toBe('sheet');
    sheet.open(null);
    expect(sheet.isOpen).toBe(true);
    expect(gsap.getTweensOf(dialog).length).toBeGreaterThan(0);
    expect(gsap.getTweensOf(main)).toHaveLength(1);
    expect(document.documentElement.style.overflow).toBe('hidden');
    sheet.close();
    expect(sheet.isOpen).toBe(false);
    expect(document.documentElement.style.overflow).toBe('');
    for (const tween of gsap.getTweensOf(main)) tween.progress(1);
    expect(main.style.cssText).toBe('color: red;');
    sheet.destroy();
    expect(dialog.hasAttribute('data-mk-variant')).toBe(false);
  });

  test('destroy while open puts the underlay back at once; reduced motion does not move it', () => {
    const host = mount(sheetMarkup);
    const dialog = host.querySelector('dialog')!;
    const main = host.querySelector('main')!;
    const sheet = createDialog(dialog, { variant: 'sheet' });
    sheet.open(null);
    sheet.destroy();
    expect(main.style.cssText).toBe('color: red;');
    media.reduced = true;
    const again = createDialog(dialog, { variant: 'sheet' });
    again.open(null);
    expect(gsap.getTweensOf(main)).toHaveLength(0);
    again.destroy();
  });
});

describe('dialog reopened before the native close event', () => {
  // Browsers queue the `close` event of dialog.close() as a task; the jsdom shim fires it at once. A reopen in
  // between used to read that late event as someone else closing it: isOpen false with the <dialog> still open.
  const queueCloseEvent = (dialog: HTMLDialogElement) => {
    dialog.close = function (this: HTMLDialogElement) {
      if (!this.hasAttribute('open')) return;
      this.removeAttribute('open');
      delete this.dataset.modal;
      setTimeout(() => this.dispatchEvent(new Event('close')), 0);
    };
  };

  test('close() then open() in the same task stays open', async () => {
    media.reduced = true;
    const host = mount('<button id="go">Abrir</button><dialog class="mk-dialog"><p>Hola</p></dialog>');
    const dialog = host.querySelector('dialog')!;
    queueCloseEvent(dialog);
    const onClose = vi.fn();
    const surface = createDialog(dialog, { triggers: false, onClose });
    surface.open();
    surface.close();
    expect(onClose).toHaveBeenCalledTimes(1);
    surface.open();
    await new Promise((done) => setTimeout(done, 10));
    expect(surface.isOpen).toBe(true);
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
    // A close from outside (form method="dialog", dialog.close()) is still noticed.
    dialog.close();
    await new Promise((done) => setTimeout(done, 10));
    expect(surface.isOpen).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(2);
    surface.destroy();
  });
});
