import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { initCatalogue } from '../src/scripts/catalogue.ts';
import { parse, slugify } from '../src/lib/markdown.ts';
import { CURRENT_VERSION, PORTFOLIO_URL, releases } from '../src/lib/releases.ts';

const tick = (ms = 0) => new Promise(done => setTimeout(done, ms));

/**
 * The catalogue with fake Motion Kit parts: each fake records what the catalogue asked of it, so the tests check the
 * catalogue's logic (what mounts when, what filters) without running the real engines in Node.
 */
function setup({ posters = true } = {}) {
  const entries = Array.from({ length: 30 }, (_, index) => ({
    name: index === 0 ? 'chart' : `entry-${index}`,
    category: index === 0 ? 'data' : 'interface',
    search: index === 0 ? 'chart grafica numeros' : `entry-${index} interfaz`,
    // Every third entry has no poster: it falls back to a live preview.
    poster: posters && index % 3 !== 2,
  }));
  const preview = entry => entry.poster
    ? `<div class="mk-skeleton" data-preview-skeleton data-mk-ssr-loading><div data-mk-skeleton-placeholder></div><div data-mk-skeleton-content><img data-poster data-src="/previews/${entry.name}.webp" alt=""></div></div>`
    : '<div class="mk-skeleton" data-preview-skeleton data-mk-ssr-loading><div data-mk-skeleton-placeholder></div></div>';
  const dom = new JSDOM(`<html><body><main data-catalogue>
    <div data-palette-host><label data-search-box><input data-search type="search"><button type="button" data-palette>⌘K</button></label></div>
    <div data-filters><button data-mk-tab data-filter="all" aria-selected="true">Todos</button><button data-mk-tab data-filter="data" aria-selected="false">Datos</button><button data-mk-tab data-filter="interface" aria-selected="false">Interfaces</button></div>
    <p data-results role="status"></p>
    ${entries.map(entry => `<article data-card data-name="${entry.name}" data-category="${entry.category}" data-search-text="${entry.search}"><div data-preview>${preview(entry)}</div><a data-preview-open href="/${entry.name}/">${entry.name}</a><p class="piece-description">Descripción de ${entry.name}</p></article>`).join('')}
    <div data-empty hidden><div data-empty-state></div></div><span data-more-wrap><button data-more>Ver más</button></span>
    <dialog data-viewer><h2 data-viewer-title></h2><a data-viewer-docs>Docs</a><button data-viewer-close data-mk-part="close">Cerrar</button><div data-viewer-skeleton></div><iframe data-viewer-frame title="Demo"></iframe></dialog>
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
  const calls = [];
  const record = (part, method, detail) => calls.push({ part, method, ...detail });
  let paletteSelect;
  const options = {
    hoverDelay: 0,
    leaveDelay: 0,
    maxLoading: 3,
    dialog(element) {
      record('dialog', 'create');
      const close = () => { record('dialog', 'close'); element.close(); element.dispatchEvent(new window.CustomEvent('mk:closed')); };
      const onClick = event => { if (event.target.closest('[data-mk-part=close]')) close(); };
      element.addEventListener('click', onClick);
      return {
        open(origin) { record('dialog', 'open', { origin }); element.showModal(); }, close,
        destroy() { record('dialog', 'destroy'); element.removeEventListener('click', onClick); if (element.open) element.close(); },
      };
    },
    palette(host, items, onSelect) {
      record('palette', 'create', { items });
      paletteSelect = id => { onSelect(id); host.dispatchEvent(new window.CustomEvent('mk:close')); };
      return { open(origin) { record('palette', 'open', { origin }); }, destroy() { record('palette', 'destroy'); } };
    },
    tabs(list, onSelect) {
      const tabs = [...list.querySelectorAll('[data-mk-tab]')];
      const select = index => { tabs.forEach((tab, i) => tab.setAttribute('aria-selected', String(i === index))); onSelect(index); };
      const onClick = event => { const tab = event.target.closest('[data-mk-tab]'); if (tab) select(tabs.indexOf(tab)); };
      list.addEventListener('click', onClick);
      record('tabs', 'create', { selected: tabs.findIndex(tab => tab.getAttribute('aria-selected') === 'true') });
      return { select, destroy() { record('tabs', 'destroy'); list.removeEventListener('click', onClick); } };
    },
    skeleton(box) {
      const state = { loading: true };
      record('skeleton', 'create', { box });
      return { setLoading(loading) { state.loading = loading; box.dataset.loading = String(loading); }, destroy() {} };
    },
    empty(host, onReset) {
      host.innerHTML = '<h3>Sin resultados</h3><button data-mk-action="reset">Limpiar búsqueda</button>';
      host.querySelector('button').addEventListener('click', onReset);
      return { destroy() { host.innerHTML = ''; } };
    },
    more(wrap) {
      return { run(action) { record('more', 'run'); return Promise.resolve(action()).then(() => true); }, destroy() {} };
    },
    reveal(cards) { record('reveal', 'cards', { count: cards.length }); },
  };
  const dispose = initCatalogue(root, options);
  const cards = [...root.querySelectorAll('[data-card]')];
  const card = name => cards.find(item => item.dataset.name === name);
  const pointer = (target, type) => target.dispatchEvent(new window.PointerEvent(type, { pointerType: 'mouse', bubbles: false }));
  return { dom, window, document, root, cards, card, dispose, options, calls, disconnected: () => disconnected,
    enter: item => intersect([{ target: item, isIntersecting: true }]),
    leave: item => intersect([{ target: item, isIntersecting: false }]),
    hover: item => pointer(item.querySelector('[data-preview]'), 'pointerenter'),
    unhover: item => pointer(item.querySelector('[data-preview]'), 'pointerleave'),
    choose: id => paletteSelect(id),
    key: (key, init = {}) => document.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })),
    visible: () => cards.filter(item => !item.hidden),
    frames: () => root.querySelectorAll('[data-preview] iframe').length,
    search(value) { const input = root.querySelector('[data-search]'); input.value = value; input.dispatchEvent(new window.Event('input')); },
    close() { dispose(); dom.window.close(); },
  };
}

test('pagination, case and accent insensitive search, and the empty state resets', () => {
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
    assert.match(env.root.querySelector('[data-empty-state]').textContent, /Sin resultados/);
    env.root.querySelector('[data-mk-action=reset]').click();
    assert.equal(env.visible().length, 12);
    assert.equal(env.root.querySelector('[data-search]').value, '');
    assert.equal(env.root.querySelector('[data-filter=all]').getAttribute('aria-selected'), 'true');
  } finally { env.close(); }
});

test('a card with a poster loads its image near the viewport, not a live demo', () => {
  const env = setup();
  try {
    const chart = env.card('chart');
    const image = chart.querySelector('img[data-poster]');
    assert.equal(image.hasAttribute('src'), false);
    env.enter(chart);
    assert.equal(image.getAttribute('src'), '/previews/chart.webp');
    assert.equal(chart.querySelector('iframe'), null);
    const skeleton = env.calls.find(call => call.part === 'skeleton' && call.box === chart.querySelector('[data-preview-skeleton]'));
    assert.ok(skeleton, 'the card skeleton is created');
    assert.equal(skeleton.box.dataset.loading, undefined);
    image.dispatchEvent(new env.window.Event('load'));
    assert.equal(skeleton.box.dataset.loading, 'false');
  } finally { env.close(); }
});

test('a broken poster falls back to the live preview', () => {
  const env = setup();
  try {
    const chart = env.card('chart');
    env.enter(chart);
    chart.querySelector('img[data-poster]').dispatchEvent(new env.window.Event('error'));
    assert.equal(chart.querySelector('iframe').getAttribute('src'), '/preview/chart/');
  } finally { env.close(); }
});

test('hovering a poster card mounts its live demo over the poster; leaving removes it; one at a time', async () => {
  const env = setup();
  try {
    const [first, second] = [env.card('chart'), env.card('entry-1')];
    env.enter(first);
    env.enter(second);
    env.hover(first);
    await tick();
    assert.equal(first.querySelector('iframe').getAttribute('src'), '/preview/chart/');
    env.hover(second);
    await tick();
    assert.equal(first.querySelector('iframe'), null);
    assert.equal(second.querySelector('iframe').getAttribute('src'), '/preview/entry-1/');
    env.unhover(second);
    await tick();
    assert.equal(second.querySelector('iframe'), null);
  } finally { env.close(); }
});

test('cards without a poster load live, at most three at a time, and unload after leaving', () => {
  const env = setup();
  try {
    const live = env.cards.filter((_, index) => index % 3 === 2).slice(0, 4);
    live.forEach(env.enter);
    assert.equal(env.frames(), 3);
    live[0].querySelector('iframe').dispatchEvent(new env.window.Event('load'));
    assert.equal(env.frames(), 4);
    env.leave(live[0]);
    assert.equal(live[0].querySelector('iframe'), null);
  } finally { env.close(); }
});

test('filtering a focused live demo still unloads the hidden demo', () => {
  const env = setup();
  try {
    const live = env.cards[2];
    env.enter(live);
    live.querySelector('iframe').focus();
    env.root.querySelector('[data-filter=data]').click();
    assert.equal(live.hidden, true);
    assert.equal(live.querySelector('iframe'), null);
    assert.equal(env.visible().length, 1);
  } finally { env.close(); }
});

test('the expanded viewer drops live cards and restores previews, focus and scrolling on close', () => {
  const env = setup();
  try {
    const live = env.cards[2];
    env.enter(live);
    const trigger = env.card('chart').querySelector('[data-preview-open]');
    trigger.click();
    const viewer = env.root.querySelector('[data-viewer]');
    const frame = env.root.querySelector('[data-viewer-frame]');
    assert.equal(viewer.open, true);
    assert.equal(frame.getAttribute('src'), '/preview/chart/?mode=full');
    assert.equal(env.frames(), 0);
    assert.equal(env.document.documentElement.classList.contains('catalogue-dialog-open'), true);
    env.root.querySelector('[data-viewer-close]').click();
    assert.equal(viewer.open, false);
    assert.equal(frame.hasAttribute('src'), false);
    // The live card comes back, and focus returning to the chart card brings its live demo too.
    assert.ok(live.querySelector('iframe'));
    assert.ok(env.card('chart').querySelector('iframe'));
    assert.equal(env.frames(), 2);
    assert.equal(env.document.activeElement, trigger);
    assert.equal(env.document.documentElement.classList.contains('catalogue-dialog-open'), false);
  } finally { env.close(); }
});

test('modified link clicks preserve normal documentation navigation', () => {
  const env = setup();
  try {
    const event = new env.window.MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true });
    env.card('chart').querySelector('[data-preview-open]').dispatchEvent(event);
    assert.equal(event.defaultPrevented, false);
    assert.equal(env.root.querySelector('[data-viewer]').open, false);
  } finally { env.close(); }
});

test('only the expanded preview can request closing its parent viewer', () => {
  const env = setup();
  try {
    env.card('chart').querySelector('[data-preview-open]').click();
    const viewer = env.root.querySelector('[data-viewer]');
    const frame = env.root.querySelector('[data-viewer-frame]');
    env.window.dispatchEvent(new env.window.MessageEvent('message', { origin: 'https://other.example', data: { type: 'mk-preview:escape' }, source: frame.contentWindow }));
    assert.equal(viewer.open, true);
    env.window.dispatchEvent(new env.window.MessageEvent('message', { origin: env.window.location.origin, data: { type: 'mk-preview:escape' }, source: frame.contentWindow }));
    assert.equal(viewer.open, false);
  } finally { env.close(); }
});

test('the command palette grows from the search box with ⌘K and "/", lists every entry and opens the chosen demo', () => {
  const env = setup();
  try {
    const box = env.root.querySelector('[data-search-box]');
    const created = env.calls.find(call => call.part === 'palette' && call.method === 'create');
    assert.equal(created.items.length, 30);
    assert.deepEqual(created.items[0], { id: 'chart', label: 'chart', group: 'Datos', keywords: ['Descripción de chart'] });
    env.key('k', { ctrlKey: true });
    env.key('/');
    env.root.querySelector('[data-palette]').click();
    const opens = env.calls.filter(call => call.part === 'palette' && call.method === 'open');
    assert.equal(opens.length, 3);
    assert.ok(opens.every(call => call.origin === box));
    env.choose('chart');
    assert.equal(env.root.querySelector('[data-viewer]').open, true);
    assert.equal(env.root.querySelector('[data-viewer-frame]').getAttribute('src'), '/preview/chart/?mode=full');
    assert.equal(env.calls.filter(call => call.part === 'dialog' && call.method === 'open').at(-1).origin, env.card('chart').querySelector('[data-preview-open]'));
  } finally { env.close(); }
});

test('"/" typed in a field does not open the palette', () => {
  const env = setup();
  try {
    const input = env.root.querySelector('[data-search]');
    input.focus();
    input.dispatchEvent(new env.window.KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true }));
    assert.equal(env.calls.filter(call => call.part === 'palette' && call.method === 'open').length, 0);
  } finally { env.close(); }
});

test('"Ver más" reveals the next page at once, then loads their posters and lets them enter', async () => {
  const env = setup();
  try {
    env.root.querySelector('[data-more]').click();
    assert.equal(env.visible().length, 24);
    const added = env.visible().slice(12);
    assert.ok(added.filter(card => card.querySelector('img[data-poster]')).every(card => card.querySelector('img[data-poster]').getAttribute('src')));
    assert.ok(env.calls.some(call => call.part === 'more' && call.method === 'run'));
    assert.deepEqual(env.calls.filter(call => call.part === 'reveal').at(-1), { part: 'reveal', method: 'cards', count: 12 });
  } finally { env.close(); }
});

test('cleanup disconnects observers and removes all preview frames', () => {
  const env = setup();
  try {
    env.enter(env.cards[2]);
    env.dispose();
    assert.equal(env.disconnected(), true);
    assert.equal(env.frames(), 0);
    env.search('unknown');
    assert.equal(env.visible().length, 12);
    assert.ok(['dialog', 'palette', 'tabs'].every(part => env.calls.some(call => call.part === part && call.method === 'destroy')));
  } finally { env.dom.window.close(); }
});

test('restoring the document preserves the selected category', () => {
  const env = setup();
  let restored;
  try {
    env.root.querySelector('[data-filter=data]').click();
    env.dispose();
    restored = initCatalogue(env.root, env.options);
    assert.deepEqual(env.visible().map(card => card.dataset.name), ['chart']);
    assert.equal(env.root.querySelector('[data-filter=data]').getAttribute('aria-selected'), 'true');
    assert.equal(env.calls.filter(call => call.part === 'tabs' && call.method === 'create').at(-1).selected, 1);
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
    assert.equal(env.calls.find(call => call.part === 'dialog').method, 'create');
    const trigger = env.card('chart').querySelector('[data-preview-open]');
    trigger.click();
    const open = env.calls.filter(call => call.part === 'dialog').at(-1);
    assert.equal(open.method, 'open');
    assert.equal(open.origin, trigger);
    env.dispose();
    assert.equal(env.calls.filter(call => call.part === 'dialog').at(-1).method, 'destroy');
  } finally { env.close(); }
});

test('markdown parser extracts headings, tables, lists and fenced code blocks cleanly', () => {
  const blocks = parse('# dialog\n\nTexto con `codigo` y **énfasis**.\n\n## HTML / Astro\n\n```html\n<mk-dialog></mk-dialog>\n```\n\n| Opción | Valor |\n| --- | --- |\n| `open` | `true` |');
  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[0].id, 'dialog');
  assert.equal(blocks[2].type, 'heading');
  assert.equal(blocks[2].id, slugify('HTML / Astro'));
  assert.equal(blocks[3].type, 'code');
  assert.equal(blocks[3].lang, 'html');
  assert.match(blocks[4].html, /<table/);
});

test('releases changelog starts at CURRENT_VERSION and covers all historical versions down to 0.1.0', () => {
  assert.equal(releases[0].version, CURRENT_VERSION);
  assert.equal(releases.at(-1).version, '0.1.0');
  assert.ok(releases.every(rel => rel.title && rel.summary && rel.highlights.length > 0));
});

test('built home presentation (/), docs catalogue (/components/), portfolio links and motion nav indicators are present', () => {
  assert.equal(PORTFOLIO_URL, 'https://portfolio-14t2.vercel.app/');
  const distDir = resolve(process.cwd(), 'dist');
  if (!existsSync(resolve(distDir, 'index.html'))) return;

  const homeHtml = readFileSync(resolve(distDir, 'index.html'), 'utf8');
  const componentsHtml = readFileSync(resolve(distDir, 'components/index.html'), 'utf8');

  // Home presentation (/): full-width home-shell, mouse-reactive dot grid, the typeface intro that settles into
  // the "motion kit" title, package-manager tabs, the four-door bento (glow + fade entrance), stretch-footer,
  // sticky pill header and portfolio links
  assert.match(homeHtml, /class="home-shell"/);
  assert.match(homeHtml, /data-home-bg/);
  assert.match(homeHtml, /data-dot-grid/);
  assert.match(homeHtml, /data-home-intro/);
  assert.match(homeHtml, /data-intro-word/);
  assert.match(homeHtml, /data-hero-motion/);
  assert.match(homeHtml, /data-hero-kit/);
  assert.match(homeHtml, /data-hero-pm-tabs/);
  assert.match(homeHtml, /data-home-bento/);
  assert.equal(homeHtml.match(/data-home-door data-mk-fade-item/g)?.length, 4);
  assert.match(homeHtml, /<mk-fade-content/);
  // Personal-use fonts (public/local-fonts/, git-ignored) are used only when their files exist.
  const heroFont = existsSync(resolve(process.cwd(), 'public/local-fonts/porkys.ttf'));
  if (heroFont) assert.match(homeHtml, /dataset\.heroFont='local'/);
  else assert.doesNotMatch(homeHtml, /local-fonts/);
  assert.match(homeHtml, /data-mk="stretch-footer"/);
  assert.match(homeHtml, /data-mk-phantom/);
  assert.match(homeHtml, /data-mk-footer-title/);
  assert.match(homeHtml, /data-mk-sticky-surface/);
  assert.match(homeHtml, /data-mk="dock-pill"/);
  assert.match(homeHtml, /href="\/components\/"/);
  assert.match(homeHtml, /href="\/getting-started\/"/);
  assert.match(homeHtml, /href="\/design\/"/);
  assert.match(homeHtml, /href="\/releases\/"/);
  assert.match(homeHtml, /data-docs-nav-pill/);
  assert.ok(homeHtml.split(PORTFOLIO_URL).length - 1 >= 3, 'Portfolio URL appears in header nav, mobile drawer, and stretch-footer');

  // Docs catalogue (/components/) has 3-column docs-shell, sidebar gliding hover pill, and TOC rail indicator
  assert.match(componentsHtml, /class="docs-shell"/);
  assert.match(componentsHtml, /data-sidebar-hover-pill/);
  assert.match(componentsHtml, /data-toc-indicator/);
  assert.ok(componentsHtml.includes(PORTFOLIO_URL));
});
