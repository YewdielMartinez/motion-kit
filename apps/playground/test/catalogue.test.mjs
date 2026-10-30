import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { initCatalogue } from '../src/scripts/catalogue.ts';

function setup() {
  const entries = Array.from({ length: 30 }, (_, index) => ({
    name: index === 0 ? 'chart' : `entry-${index}`,
    category: index === 0 ? 'data' : 'interface',
    search: index === 0 ? 'chart grafica numeros' : `entry-${index} interfaz`,
  }));
  const dom = new JSDOM(`<html><body><main data-catalogue>
    <input data-search type="search"><button data-filter="all" aria-pressed="true">Todos</button>
    <button data-filter="data" aria-pressed="false">Datos</button><p data-results role="status"></p>
    ${entries.map(entry => `<article data-card data-name="${entry.name}" data-category="${entry.category}" data-search-text="${entry.search}"><div data-preview></div><a data-preview-open href="/${entry.name}/">${entry.name}</a></article>`).join('')}
    <div data-empty hidden><button data-reset>Limpiar</button></div><button data-more>Ver más</button>
    <dialog data-viewer><h2 data-viewer-title></h2><a data-viewer-docs>Docs</a><button data-viewer-close data-mk-part="close">Cerrar</button><iframe data-viewer-frame title="Demo"></iframe></dialog>
  </main></body></html>`, { url: 'https://motion-kit.example/', pretendToBeVisual: true });
  const { window } = dom;
  let intersect;
  let disconnected = false;
  window.IntersectionObserver = class {
    constructor(callback) { intersect = callback; }
    observe() {}
    disconnect() { disconnected = true; }
  };
  window.ResizeObserver = class { observe() {} disconnect() {} };
  window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  window.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new window.Event('close')); };
  const document = window.document;
  const root = document.querySelector('[data-catalogue]');
  const dialogCalls = [];
  const options = { dialogFactory(element) {
    dialogCalls.push({ method: 'create' });
    const close = () => { dialogCalls.push({ method: 'close' }); element.close(); element.dispatchEvent(new window.CustomEvent('mk:closed')); };
    const onClick = event => { if (event.target.closest('[data-mk-part=close]')) close(); };
    element.addEventListener('click', onClick);
    return {
      open(origin) { dialogCalls.push({ method: 'open', origin }); element.showModal(); }, close,
      destroy() { dialogCalls.push({ method: 'destroy' }); element.removeEventListener('click', onClick); if (element.open) element.close(); },
    };
  } };
  const dispose = initCatalogue(root, options);
  const cards = [...root.querySelectorAll('[data-card]')];
  return { dom, window, document, root, cards, dispose, options, dialogCalls, disconnected: () => disconnected,
    enter: card => intersect([{ target: card, isIntersecting: true }]),
    leave: card => intersect([{ target: card, isIntersecting: false }]),
    visible: () => cards.filter(card => !card.hidden),
    search(value) { const input = root.querySelector('[data-search]'); input.value = value; input.dispatchEvent(new window.Event('input')); },
    close() { dispose(); dom.window.close(); },
  };
}

test('pagination, case and accent insensitive search, and reset', () => {
  const env = setup();
  try {
    assert.equal(env.visible().length, 12);
    env.root.querySelector('[data-more]').click();
    assert.equal(env.visible().length, 24);
    env.search('NÚMEROS');
    assert.deepEqual(env.visible().map(card => card.dataset.name), ['chart']);
    env.search('unknown-component');
    assert.equal(env.visible().length, 0);
    assert.equal(env.root.querySelector('[data-empty]').hidden, false);
    env.root.querySelector('[data-reset]').click();
    assert.equal(env.visible().length, 12);
    assert.equal(env.root.querySelector('[data-search]').value, '');
  } finally { env.close(); }
});

test('previews mount near the viewport and unload after leaving', () => {
  const env = setup();
  try {
    assert.equal(env.root.querySelectorAll('[data-preview] iframe').length, 0);
    env.enter(env.cards[0]);
    assert.equal(env.cards[0].querySelector('iframe').getAttribute('src'), '/preview/chart/');
    env.leave(env.cards[0]);
    assert.equal(env.cards[0].querySelector('iframe'), null);
  } finally { env.close(); }
});

test('filtering a focused iframe still unloads the hidden demo', () => {
  const env = setup();
  try {
    env.enter(env.cards[1]);
    env.cards[1].querySelector('iframe').focus();
    env.root.querySelector('[data-filter=data]').click();
    assert.equal(env.cards[1].hidden, true);
    assert.equal(env.cards[1].querySelector('iframe'), null);
    assert.equal(env.visible().length, 1);
  } finally { env.close(); }
});

test('expanded viewer pauses cards and restores previews, focus and scrolling on close', () => {
  const env = setup();
  try {
    env.enter(env.cards[0]);
    const trigger = env.cards[0].querySelector('[data-preview-open]');
    trigger.click();
    const viewer = env.root.querySelector('[data-viewer]');
    const frame = env.root.querySelector('[data-viewer-frame]');
    assert.equal(viewer.open, true);
    assert.equal(frame.getAttribute('src'), '/preview/chart/?mode=full');
    assert.equal(env.root.querySelectorAll('[data-preview] iframe').length, 0);
    assert.equal(env.document.documentElement.classList.contains('catalogue-dialog-open'), true);
    env.root.querySelector('[data-viewer-close]').click();
    assert.equal(viewer.open, false);
    assert.equal(frame.hasAttribute('src'), false);
    assert.equal(env.root.querySelectorAll('[data-preview] iframe').length, 1);
    assert.equal(env.document.activeElement, trigger);
    assert.equal(env.document.documentElement.classList.contains('catalogue-dialog-open'), false);
  } finally { env.close(); }
});

test('modified link clicks preserve normal documentation navigation', () => {
  const env = setup();
  try {
    const event = new env.window.MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true });
    env.cards[0].querySelector('[data-preview-open]').dispatchEvent(event);
    assert.equal(event.defaultPrevented, false);
    assert.equal(env.root.querySelector('[data-viewer]').open, false);
  } finally { env.close(); }
});

test('only the expanded preview can request closing its parent viewer', () => {
  const env = setup();
  try {
    env.cards[0].querySelector('[data-preview-open]').click();
    const viewer = env.root.querySelector('[data-viewer]');
    const frame = env.root.querySelector('[data-viewer-frame]');
    env.window.dispatchEvent(new env.window.MessageEvent('message', { origin: 'https://other.example', data: { type: 'mk-preview:escape' }, source: frame.contentWindow }));
    assert.equal(viewer.open, true);
    env.window.dispatchEvent(new env.window.MessageEvent('message', { origin: env.window.location.origin, data: { type: 'mk-preview:escape' }, source: frame.contentWindow }));
    assert.equal(viewer.open, false);
  } finally { env.close(); }
});

test('cleanup disconnects observers and removes all preview frames', () => {
  const env = setup();
  try {
    env.enter(env.cards[0]);
    env.dispose();
    assert.equal(env.disconnected(), true);
    assert.equal(env.root.querySelectorAll('[data-preview] iframe').length, 0);
    env.search('unknown');
    assert.equal(env.visible().length, 12);
  } finally { env.dom.window.close(); }
});

test('restoring the document preserves the selected filter', () => {
  const env = setup();
  let restored;
  try {
    env.root.querySelector('[data-filter=data]').click();
    env.dispose();
    restored = initCatalogue(env.root, env.options);
    assert.deepEqual(env.visible().map(card => card.dataset.name), ['chart']);
    assert.equal(env.root.querySelector('[data-filter=data]').getAttribute('aria-pressed'), 'true');
  } finally { restored?.(); env.dom.window.close(); }
});

test('restoring the document preserves the expanded page size', () => {
  const env = setup();
  let restored;
  try {
    env.root.querySelector('[data-more]').click();
    env.dispose();
    restored = initCatalogue(env.root, env.options);
    assert.equal(env.visible().length, 24);
  } finally { restored?.(); env.dom.window.close(); }
});

test('opens and destroys the Motion Kit dialog through its component API', () => {
  const env = setup();
  try {
    assert.equal(env.dialogCalls[0]?.method, 'create');
    const trigger = env.cards[0].querySelector('[data-preview-open]');
    trigger.click();
    assert.equal(env.dialogCalls.at(-1).method, 'open');
    assert.equal(env.dialogCalls.at(-1).origin, trigger);
    env.dispose();
    assert.equal(env.dialogCalls.at(-1).method, 'destroy');
  } finally { env.close(); }
});
