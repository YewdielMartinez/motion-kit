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

describe('dialog close on the element itself (no copy)', () => {
  const finish = () => {
    for (const animation of gsap.globalTimeline.getChildren(true, true, true)) animation.progress(1);
  };
  const setup = (options: Parameters<typeof createDialog>[1] = {}, attrs = '') => {
    media.reduced = false;
    const host = mount(`<button id="go">Abrir</button><dialog class="mk-dialog" ${attrs}><h2 data-mk-part="title" data-mk-shared="t">Hola</h2><p>Texto</p></dialog>`);
    const dialog = host.querySelector('dialog')!;
    const go = host.querySelector<HTMLElement>('#go')!;
    // jsdom lays nothing out: give the surface the box a browser would.
    dialog.getBoundingClientRect = () => new DOMRect(100, 100, 400, 300);
    const surface = createDialog(dialog, { triggers: false, ...options });
    return { host, dialog, go, surface };
  };

  test('no copy: the real dialog stays open and inert until its animation ends, then closes, gives the focus back and fires mk:after-close', () => {
    const onClose = vi.fn();
    const onAfterClose = vi.fn();
    const { dialog, go, surface } = setup({ onClose, onAfterClose });
    const after = vi.fn();
    dialog.addEventListener('mk:after-close', after);
    surface.open(go);
    finish();
    surface.close();
    expect(document.querySelector('[data-mk-ghost]')).toBeNull();
    expect(surface.isOpen).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(dialog.hasAttribute('popover')).toBe(false);
    expect(dialog.hasAttribute('data-mk-closing')).toBe(true);
    // Nothing inside answers while it folds away.
    const clicked = vi.fn();
    dialog.querySelector('p')!.addEventListener('click', clicked);
    dialog.querySelector('p')!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(clicked).not.toHaveBeenCalled();
    expect(onAfterClose).not.toHaveBeenCalled();
    finish();
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(dialog.hasAttribute('data-mk-closing')).toBe(false);
    expect(document.activeElement).toBe(go);
    expect(onAfterClose).toHaveBeenCalledTimes(1);
    expect(after).toHaveBeenCalledTimes(1);
    surface.destroy();
  });

  test('opened again mid-close: the close stops, no after-close, and it is a normal open dialog', () => {
    const onAfterClose = vi.fn();
    const { dialog, go, surface } = setup({ onAfterClose });
    surface.open(go);
    finish();
    surface.close();
    surface.open(go);
    expect(surface.isOpen).toBe(true);
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(dialog.hasAttribute('popover')).toBe(false);
    expect(dialog.hasAttribute('data-mk-closing')).toBe(false);
    finish();
    expect(onAfterClose).not.toHaveBeenCalled();
    expect(dialog.hasAttribute('open')).toBe(true);
    surface.destroy();
  });

  test('destroyed mid-close: the dialog closes at once and no after-close comes', () => {
    const onAfterClose = vi.fn();
    const { dialog, go, surface } = setup({ onAfterClose });
    surface.open(go);
    finish();
    surface.close();
    surface.destroy();
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(dialog.hasAttribute('data-mk-closing')).toBe(false);
    finish();
    expect(onAfterClose).not.toHaveBeenCalled();
  });

  test('destroy() is not a close: no onClose (React StrictMode remounts), no after-close', () => {
    const onClose = vi.fn();
    const onAfterClose = vi.fn();
    const { go, surface } = setup({ onClose, onAfterClose });
    surface.open(go);
    surface.destroy();
    expect(onClose).not.toHaveBeenCalled();
    expect(onAfterClose).not.toHaveBeenCalled();
  });

  test('reduced motion: after-close comes at once', () => {
    const onAfterClose = vi.fn();
    const { go, surface } = setup({ onAfterClose });
    media.reduced = true;
    surface.open(go);
    surface.close();
    expect(onAfterClose).toHaveBeenCalledTimes(1);
    surface.destroy();
  });

  test('closeContent: blur by default, fade for side panels, none with animateContent false', () => {
    const blurOf = (options: Parameters<typeof createDialog>[1]) => {
      const { dialog, go, surface } = setup(options);
      surface.open(go);
      finish();
      surface.close();
      gsap.globalTimeline.getChildren(true, true, true).forEach((animation) => animation.progress(0.9));
      const filter = (dialog.querySelector('p') as HTMLElement).style.filter;
      finish();
      surface.destroy();
      document.body.innerHTML = '';
      return filter;
    };
    expect(blurOf({})).toContain('blur');
    expect(blurOf({ placement: 'side' })).toBe('');
    expect(blurOf({ animateContent: false })).toBe('');
    expect(blurOf({ placement: 'side', closeContent: 'blur' })).toContain('blur');
  });
});

describe('backdropVeil', () => {
  test('a zero blur is no blur', async () => {
    const { backdropVeil } = await import('../../src');
    const dialog = mount('<dialog class="mk-dialog"></dialog>').querySelector('dialog')!;
    const original = window.getComputedStyle;
    window.getComputedStyle = ((element: Element, pseudo?: string | null) =>
      pseudo === '::backdrop' ? ({ background: 'rgb(0 0 0 / 0.3)', backgroundColor: '', backdropFilter: 'blur(0px)' } as CSSStyleDeclaration) : original(element, pseudo)) as typeof window.getComputedStyle;
    try {
      expect(backdropVeil(dialog).style.backdropFilter).toBe('none');
    } finally {
      window.getComputedStyle = original;
    }
  });
});
