// node --test test/kit-css.test.mjs
// The production build links, per page, only the kit stylesheets the page uses and an icon font that holds
// only the icons the site names (scripts/kit-css.mjs, scripts/icon-names.mjs). These tests pin the rules
// that decide what is kept, because a missing sheet or glyph only shows up on screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fontUrls, usedIconNames } from '../scripts/icon-names.mjs';
import { loadKit } from '../scripts/kit-css.mjs';

const kit = loadKit();
const group = (name) => kit.groups.find((entry) => entry.name === name);
const hits = (name, text) => {
  const entry = group(name);
  return entry.nameRe.test(text) || entry.dataRe.test(text) || Boolean(entry.fallback?.test(text));
};

test('a sheet is picked by the exact class, tag or attribute name of its component', () => {
  assert.ok(hits('select', '<mk-select name="plan"></mk-select>'));
  assert.ok(hits('dock-pill', 'class="mk-dock-pill docs-nav"'));
  assert.ok(hits('select', 'el.setAttribute("data-mk-select", "")'));
});

test('a longer name that merely starts with the component name does not pick it', () => {
  // `mk-chat-scroll` is a utility class of the core, not the chat component.
  assert.ok(!hits('chat', 'chatScroll:"mk-chat-scroll"'));
  assert.ok(!hits('select', 'class="mk-select-all"') || group('select').tokens.has('mk-select-all'));
});

test('a recipe is picked by its data-mk name, in HTML or in compiled JSX', () => {
  assert.ok(hits('spring-cards', '<div data-mk="spring-cards">'));
  assert.ok(hits('spring-cards', 'jsx("div",{"data-mk":"spring-cards"})'));
  assert.ok(!hits('spring-cards', '<div data-mk="pop">'));
});

test('a sheet whose subject class is not its name is still found (pill -> mk-stretch, command-search -> mk-command)', () => {
  assert.ok(hits('pill', '<a class="mk-stretch">Docs</a>'));
  assert.ok(hits('command-search', '<dialog data-mk-command>'));
});

test('controls and effects stay on every page, after the recipes and before the components', () => {
  const order = kit.groups.map((entry) => entry.kind);
  assert.ok(kit.groups.filter((entry) => entry.always).every((entry) => entry.kind === 'controls' || entry.kind === 'effects'));
  assert.ok(order.indexOf('controls') > order.lastIndexOf('recipe'));
  assert.ok(order.indexOf('component') > order.lastIndexOf('effects'));
});

test('a sheet shared with another entry comes with it', () => {
  // select's stylesheet files include scroll-area's, which scroll-area owns.
  assert.ok(group('select').shares.includes('scroll-area') || group('select').requires.includes('scroll-area'));
});

test('the icon font is limited to names the sources use, and always keeps the ones the shell needs', () => {
  const names = usedIconNames();
  assert.ok(names.length > 100 && names.length < 1500, `${names.length} icons`);
  for (const name of ['close', 'search', 'expand_more', 'tune']) assert.ok(names.includes(name), name);
  assert.ok(!names.includes('zoom_out_map_zz'));
  assert.deepEqual(names, [...names].sort());
});

test('text fonts and icons are requested separately, so the text fonts keep their optical-size axis', () => {
  const [text, icons, extra] = fontUrls(
    'https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000&family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,100..700,0..1,0&display=swap',
  );
  assert.equal(extra, undefined);
  assert.ok(text.includes('family=DM+Sans') && !text.includes('Material'));
  assert.ok(icons.includes('family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,100..700,0..1,0&icon_names=') && icons.includes('close'));
});
