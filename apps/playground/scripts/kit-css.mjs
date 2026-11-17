// Production builds only: give every page the kit stylesheets it uses instead of the whole kit.
//
// `@yewdiel21/motion-kit/css` is one 686 KB sheet (about 510 KB minified) with the rules of every recipe and
// component, plus an `@import` of the Google Fonts CSS that browsers only discover after downloading it.
// A page used a few percent of it, and each preview iframe in the catalogue downloaded, parsed and
// matched all of it. The build now:
//   1. replaces the imports of `@yewdiel21/motion-kit/css` and `/css/fonts` by an empty sheet;
//   2. after the build, reads every page (its HTML, the stylesheets it links and the JS it can load) and
//      links two files in their place: `mk-base.*.css` (tokens, theme, base, controls and effects: same on
//      every page, so cached) and `mk-set.*.css` (the recipes and components whose class names, tags or
//      attributes appear), in the same order as the kit's own `index.css`;
//   3. links the Google Fonts CSS from the head instead of through `@import`.
// A sheet is picked when the page mentions one of its selectors' `mk-*` names; the sheets that a picked one
// shares or requires come with it, so the choice errs on the side of including. `MK_KIT_FROM_DIST=1` turns it off.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const kitRoot = fileURLToPath(new URL('../../../packages/motion-kit/', import.meta.url));
const emptySheet = fileURLToPath(new URL('../src/styles/empty.css', import.meta.url));
/** Recipes the site shell starts itself (src/lib/auto-lite.ts). */
const LITE = new Set(['fit-text', 'stretch-footer', 'dock-pill']);

const minify = (css) =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s*\n\s*/g, ' ')
    .replace(/\s*([{};])\s*/g, '$1')
    .trim();

export function loadKit() {
  const registry = JSON.parse(readFileSync(join(kitRoot, 'registry.json'), 'utf8'));
  const read = (file) => readFileSync(join(kitRoot, 'src', file), 'utf8').trim();
  const kinds = ['recipe', 'controls', 'effects', 'component'];
  const entries = Object.entries(registry.entries);
  const claimed = new Map(); // css file -> owner name
  const base = []; // always-on css files
  for (const file of registry.css) {
    claimed.set(file, '*');
    base.push(file);
  }
  const groups = []; // selectable: { name, kind, files, tokens, requires }
  for (const kind of kinds) {
    for (const [name, entry] of entries) {
      if (entry.kind !== kind) continue;
      const css = entry.files.filter((file) => file.endsWith('.css'));
      const own = css.filter((file) => !claimed.has(file));
      const wanted = css.filter((file) => claimed.has(file) && claimed.get(file) !== '*' && claimed.get(file) !== name);
      for (const file of own) claimed.set(file, kind === 'controls' || kind === 'effects' ? '*' : name);
      if (kind === 'controls' || kind === 'effects') base.push(...own);
      else groups.push({ name, kind, files: own, shares: wanted.map((file) => claimed.get(file)), requires: entry.requires ?? [] });
    }
  }
  // Selector names of each group, minus the names that many groups use (those say nothing about the page).
  const freq = new Map();
  for (const group of groups) {
    group.css = group.files.map(read).join('\n');
    const tokens = new Set();
    const subjects = new Set(); // the class or tag a rule starts with: what the sheet is about
    for (const [, list] of group.css.matchAll(/(?:^|[}{;])\s*([^{};@][^{}]*?)\s*\{/g)) {
      for (const token of list.matchAll(/(?:\.|\[data-|\b)(mk-[a-z0-9][a-z0-9-]*)/g)) tokens.add(token[1]);
      for (const selector of list.split(',')) {
        const first = selector.trim().split(/[\s>+~]/)[0];
        for (const token of first.matchAll(/(?:^|\.)(mk-[a-z0-9][a-z0-9-]*)/g)) subjects.add(token[1]);
      }
    }
    group.tokens = tokens;
    group.subjects = subjects;
    for (const token of tokens) freq.set(token, (freq.get(token) ?? 0) + 1);
  }
  if (process.env.KIT_CSS_REPORT) console.log('[kit-css] fallback-only:', groups.filter((g) => !g.tokens.has(`mk-${g.name}`)).map((g) => g.name).join(' '));
  for (const group of groups) {
    // The entry's own name is the signal. When its stylesheet never uses that name, fall back on the
    // names only this stylesheet uses.
    const own = `mk-${group.name}`;
    const usesName = group.tokens.has(own);
    group.nameRe = new RegExp(String.raw`(?<![A-Za-z0-9_]|--)${own}(?![A-Za-z0-9]${usesName ? '|-[A-Za-z0-9]' : ''})`);
    group.dataRe = new RegExp(String.raw`data-mk["']?\s*[=:]\s*["'][^"']*(?<![\w-])${group.name}(?![\w-])`);
    // Also the names few sheets use (exact match, so `mk-chat` does not match `mk-chat-scroll`).
    const few = [...group.tokens].filter((token) => token !== own && freq.get(token) === 1 && token.length >= 9);
    group.fallback = few.length ? new RegExp(String.raw`(?<![A-Za-z0-9_]|--)(?:${few.join('|')})(?![A-Za-z0-9]|-[A-Za-z0-9])`) : null;
  }
  const baseCss = base.map(read).join('\n');
  const fontsImport = readFileSync(join(kitRoot, 'src/css/fonts.css'), 'utf8').match(/@import url\(['"]([^'"]+)['"]\)/)?.[1];
  return { groups, baseCss, fontsImport };
}

const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
};

export function kitCss() {
  let outDir = '';
  return {
    name: 'motion-kit-css',
    hooks: {
      'astro:config:setup': ({ command, updateConfig }) => {
        if (command !== 'build' || process.env.MK_KIT_FROM_DIST) return;
        updateConfig({
          vite: {
            plugins: [
              {
                name: 'motion-kit-css-empty',
                enforce: 'pre',
                resolveId(source) {
                  if (source === '@yewdiel21/motion-kit/css' || source === '@yewdiel21/motion-kit/css/fonts') return emptySheet;
                  return null;
                },
              },
            ],
          },
        });
      },
      'astro:build:done': ({ dir }) => {
        if (process.env.MK_KIT_FROM_DIST) return;
        outDir = fileURLToPath(dir);
        run(outDir);
      },
    },
  };
}

function run(outDir) {
  const kit = loadKit();
  const astroDir = join(outDir, '_astro');
  const cache = new Map();
  const text = (file) => {
    if (!cache.has(file)) cache.set(file, existsSync(file) ? readFileSync(file, 'utf8') : '');
    return cache.get(file);
  };
  const baseName = `mk-base.${createHash('sha1').update(kit.baseCss).digest('hex').slice(0, 8)}.css`;
  writeFileSync(join(astroDir, baseName), minify(kit.baseCss));

  const sets = new Map();
  const report = {};
  const stats = { pages: 0, before: 0, after: 0 };
  const byName = new Map(kit.groups.map((group) => [group.name, group]));

  for (const file of walk(outDir)) {
    if (!file.endsWith('.html')) continue;
    let html = text(file);
    if (!/class="[^"]*\bmk-app\b/.test(html) || !html.includes('</head>')) continue;
    const rel = relative(outDir, file).replace(/\\/g, '/');
    const previewName = rel.match(/^preview\/([^/]+)\/index\.html$/)?.[1];
    const needsFull = [...html.matchAll(/data-mk="([^"]+)"/g)].some((m) => m[1].split(/\s+/).some((name) => name && !LITE.has(name)));

    // The page's text: HTML, linked stylesheets and every script it can load.
    const seen = new Set();
    // Stylesheets say what is styled, not what exists: the signal is the markup and the scripts.
    let corpus = html.replace(/<style[\s\S]*?<\/style>/g, '');
    const queue = [];
    const add = (spec, from) => {
      const target = spec.startsWith('/') ? join(outDir, spec) : join(dirname(from), spec);
      if (!seen.has(target) && /\.(js|css)$/.test(target)) {
        seen.add(target);
        queue.push(target);
      }
    };
    for (const m of html.matchAll(/(?:src|href|component-url|renderer-url|before-hydration-url)="(\/_astro\/[^"]+\.(?:js|css))"/g)) add(m[1], file);
    while (queue.length) {
      const target = queue.pop();
      let code = text(target);
      let keep = null;
      if (/[\\/]PreviewDemo\.[^\\/]+\.js$/.test(target)) {
        // The glob of every demo: keep only this preview's.
        keep = previewName && code.match(new RegExp(`"\\.\\./demos/${previewName}/React\\.tsx":\\(\\)=>[^"]*?import\\("\\./([^"]+)"\\)`));
        if (keep) add(`./${keep[1]}`, target);
      }
      if (target.endsWith('.js')) corpus += '\n' + code;
      for (const m of code.matchAll(/(?:\bfrom|\bimport)\s*["'](\.{1,2}\/[^"']+\.(?:js|css))["']/g)) add(m[1], target);
      for (const m of code.matchAll(/import\(\s*["'](\.{1,2}\/[^"']+\.js)["']\s*\)/g)) {
        if (/auto-full\./.test(m[1]) && !needsFull) continue;
        // PreviewDemo: the glob of demos is handled above; the legacy demos and the toaster load only for the previews that use them.
        if (/[\\/]PreviewDemo\./.test(target) && (/^\.\/React\./.test(m[1]) || previewName !== 'toast')) continue;
        add(m[1], target);
      }
    }

    const picked = new Set();
    const pick = (group) => {
      if (!group || picked.has(group.name)) return;
      picked.add(group.name);
      group.requires.forEach((name) => pick(byName.get(name)));
      group.shares.forEach((name) => pick(byName.get(name)));
    };
    const why = {};
    for (const group of kit.groups) {
      const hit = group.nameRe.test(corpus) ? group.name : group.dataRe.test(corpus) ? `data-mk=${group.name}` : group.fallback?.exec(corpus)?.[0];
      if (hit) {
        why[group.name] = hit;
        pick(group);
      }
    }
    report[rel] = why;
    const chosen = kit.groups.filter((group) => picked.has(group.name));
    const setCss = chosen.map((group) => group.css).join('\n');
    const setName = `mk-set.${createHash('sha1').update(setCss).digest('hex').slice(0, 8)}.css`;
    if (!sets.has(setName)) {
      writeFileSync(join(astroDir, setName), minify(setCss));
      sets.set(setName, chosen.map((group) => group.name));
    }

    const links = [
      kit.fontsImport ? `<link rel="stylesheet" href="${kit.fontsImport}">` : '',
      `<link rel="stylesheet" href="/_astro/${baseName}">`,
      chosen.length ? `<link rel="stylesheet" href="/_astro/${setName}">` : '',
    ].join('');
    const at = html.search(/<link rel="stylesheet"|<style[ >]/);
    const head = html.indexOf('</head>');
    const index = at >= 0 && at < head ? at : head;
    html = html.slice(0, index) + links + html.slice(index);
    // Two imports of the same sheet (`css/themes` from the layout and from a demo) are emitted under two names.
    const linked = new Set();
    html = html.replace(/<link rel="stylesheet" href="\/_astro\/([^"]+\.css)">/g, (whole, name) => {
      const digest = createHash('sha1').update(text(join(astroDir, name))).digest('hex');
      if (linked.has(digest)) return '';
      linked.add(digest);
      return whole;
    });
    writeFileSync(file, html);
    stats.pages += 1;
    stats.after += minify(kit.baseCss).length + minify(setCss).length;
  }
  if (process.env.KIT_CSS_REPORT) writeFileSync(process.env.KIT_CSS_REPORT, JSON.stringify(report, null, 1));
  console.log(`[kit-css] ${stats.pages} pages, ${sets.size} distinct sets, base ${(minify(kit.baseCss).length / 1024).toFixed(0)} KB`);
}
