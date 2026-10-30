// Poster images for the catalogue: one WebP per demo, captured from its /preview/<name>/ page.
// The catalogue shows the poster at once and mounts the live demo only on hover, focus or in the viewer.
//   pnpm --filter playground build && pnpm --filter playground posters             (every demo)
//   node scripts/posters.mjs --only chart,dialog      node scripts/posters.mjs --missing
// Writes public/previews/<name>.webp and src/lib/posters.json (the names that have a poster).
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = fileURLToPath(new URL('..', import.meta.url));
const dist = resolve(app, 'dist');
const output = resolve(app, 'public/previews');
const manifest = resolve(app, 'src/lib/posters.json');
// The card box is 640 × 460 CSS px (scaled down); 1.5× keeps it sharp on 2× screens.
const VIEWPORT = { width: 640, height: 460, deviceScaleFactor: 1.5 };
// Entrances (count-ups, wipes, staggered rows) must finish before the capture: wait until two small captures
// 450 ms apart are identical, at most STILL_MAX_MS (looping demos never hold still; they are taken at that point).
const SETTLE_MS = 900;
const STILL_STEP_MS = 450;
const STILL_MAX_MS = 9000;
const TABS = 3;

const argv = process.argv.slice(2);
const only = argv.includes('--only') ? new Set(argv[argv.indexOf('--only') + 1].split(',').map((name) => name.trim())) : null;
const missingOnly = argv.includes('--missing');
const browserPath = [process.env.MK_BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium', '/usr/bin/google-chrome'].find((path) => path && existsSync(path));
if (!browserPath) throw new Error('Set MK_BROWSER to a Chromium executable');
if (!existsSync(join(dist, 'preview'))) throw new Error('Build the playground first: pnpm --filter playground build');

const all = readdirSync(join(dist, 'preview'), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
const names = all.filter((name) => (!only || only.has(name)) && (!missingOnly || !existsSync(join(output, `${name}.webp`))));
mkdirSync(output, { recursive: true });

const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const file = resolve(dist, `.${pathname.endsWith('/') ? `${pathname}index.html` : extname(pathname) ? pathname : `${pathname}/index.html`}`);
  if (!file.startsWith(dist + sep) || !existsSync(file)) {
    response.writeHead(404).end();
    return;
  }
  response.setHeader('Content-Type', mime[extname(file)] ?? 'application/octet-stream');
  response.end(readFileSync(file));
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;
const port = 9400 + Math.floor(Math.random() * 90);
const profile = mkdtempSync(join(tmpdir(), 'mk-posters-'));
const browser = spawn(browserPath, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--enable-unsafe-swiftshader', 'about:blank'], { windowsHide: true, stdio: 'ignore' });
const delay = (ms) => new Promise((done) => setTimeout(done, ms));

/** One CDP page: navigate, wait for the demo, capture. */
async function openTab() {
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((done) => socket.addEventListener('open', done, { once: true }));
  let sequence = 0;
  const pending = new Map();
  const errors = [];
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id) {
      pending.get(message.id)?.(message);
      pending.delete(message.id);
    } else if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
  });
  const send = (method, params = {}) =>
    new Promise((done, reject) => {
      const id = ++sequence;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, 30000);
      pending.set(id, (message) => {
        clearTimeout(timer);
        if (message.error) reject(new Error(message.error.message));
        else done(message.result);
      });
      socket.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { ...VIEWPORT, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }, { name: 'prefers-reduced-motion', value: 'no-preference' }] });
  return {
    async capture(name) {
      errors.length = 0;
      await send('Page.navigate', { url: `${origin}/preview/${encodeURIComponent(name)}/` });
      let ready = false;
      for (let attempt = 0; attempt < 80 && !ready; attempt++) {
        await delay(100);
        ready = await evaluate(`(() => {
          const stage = document.querySelector('.preview-stage');
          const island = document.querySelector('astro-island');
          return document.readyState === 'complete' && document.fonts.status === 'loaded' && !!stage && (!island || !island.hasAttribute('ssr')) && !/Cargando…|No se pudo cargar/.test(stage.textContent);
        })()`).catch(() => false);
      }
      await delay(SETTLE_MS);
      const small = async () => (await send('Page.captureScreenshot', { format: 'jpeg', quality: 40, clip: { x: 0, y: 0, width: VIEWPORT.width, height: VIEWPORT.height, scale: 0.35 } })).data;
      let still = false;
      let previous = await small();
      for (let waited = 0; waited < STILL_MAX_MS && !still; waited += STILL_STEP_MS) {
        await delay(STILL_STEP_MS);
        const next = await small();
        still = next === previous;
        previous = next;
      }
      const shot = await send('Page.captureScreenshot', { format: 'webp', quality: 80 });
      writeFileSync(join(output, `${name}.webp`), Buffer.from(shot.data, 'base64'));
      return { ready, still, errors: [...errors] };
    },
    close: () => socket.close(),
  };
}

const problems = [];
const moving = [];
try {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      await fetch(`http://127.0.0.1:${port}/json/version`);
      break;
    } catch {
      await delay(100);
    }
  }
  const queue = [...names];
  let done = 0;
  await Promise.all(
    Array.from({ length: Math.min(TABS, queue.length) }, async () => {
      const tab = await openTab();
      for (let name = queue.shift(); name; name = queue.shift()) {
        const result = await tab.capture(name).catch((error) => ({ ready: false, errors: [String(error)] }));
        if (!result.ready || result.errors.length) problems.push({ name, ...result });
        else if (!result.still) moving.push(name);
        process.stdout.write(`\r${++done}/${names.length} ${name.padEnd(28)}`);
      }
      tab.close();
    }),
  );
} finally {
  browser.kill();
  server.close();
  await delay(300);
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {
    // The browser may still hold the profile for a moment on Windows.
  }
}

// Only demos whose poster exists (and that still have a page) are listed.
const posters = all.filter((name) => existsSync(join(output, `${name}.webp`)));
writeFileSync(manifest, `${JSON.stringify(posters, null, 2)}\n`);
process.stdout.write(`\n${names.length} captured, ${posters.length} posters listed in src/lib/posters.json\n`);
if (moving.length) process.stdout.write(`Never held still (looping), taken after ${STILL_MAX_MS / 1000} s: ${moving.join(', ')}
`);
if (problems.length) {
  process.stdout.write(`Check by eye (not ready or with errors):\n${problems.map((p) => `  ${p.name}: ${p.ready ? '' : 'not ready '}${p.errors.join(' | ').slice(0, 160)}`).join('\n')}\n`);
}
