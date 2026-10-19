// Measure open/close timings of the playground surfaces and compare them with
// Stepbro's live measurements (Stepbro - Kit de replicacion/capturas/en-vivo/tiempos-medidos.json).
//
// Real clicks go through CDP; a page-side sampler records every frame the visual
// state of the surface (rect, transform, clip-path, opacity, filter of it and its
// parts, plus the closing ghost). "First change" is the first frame that differs
// from before the click; "settled" is the last frame that still changed — the
// same reading as Stepbro's screencast numbers. Run: pnpm timings (after pnpm build).
import { spawn, execSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const PORT = 4398;
const CDP = 9398;
const TOLERANCE = 80;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const browserPath = [
  process.env.MK_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((path) => path && existsSync(path));
if (!browserPath) throw new Error('No Chromium-based browser found. Set MK_BROWSER.');

// Stepbro's numbers (first change → settled, ms), from the kit when it is next to the repo.
const kitFile = join(ROOT, 'Stepbro - Kit de replicacion', 'capturas', 'en-vivo', 'tiempos-medidos.json');
const kit = existsSync(kitFile) ? JSON.parse(readFileSync(kitFile, 'utf8')) : {};
const stepbro = (key, first, settled) => {
  const entry = kit[key];
  return entry?.first_change_ms != null ? { first: entry.first_change_ms, settled: entry.settled_ms } : { first, settled };
};

if (!existsSync(join(ROOT, 'apps/playground/dist/index.html'))) {
  execSync('pnpm build', { cwd: ROOT, stdio: 'inherit' });
  execSync('pnpm --filter playground build', { cwd: ROOT, stdio: 'inherit' });
}

const server = spawn('pnpm', ['--filter', 'playground', 'preview', '--port', String(PORT), '--host', '127.0.0.1'], {
  cwd: ROOT,
  shell: true,
  stdio: 'ignore',
});
const profile = mkdtempSync(join(tmpdir(), 'mk-timings-'));
const browser = spawn(browserPath, ['--headless=new', `--remote-debugging-port=${CDP}`, `--user-data-dir=${profile}`, '--no-first-run', 'about:blank']);

async function waitFor(url) {
  for (let i = 0; i < 100; i++) {
    try {
      const response = await fetch(url);
      if (response.ok) return response;
    } catch {
      /* not up yet */
    }
    await sleep(200);
  }
  throw new Error(`timeout waiting for ${url}`);
}

// Runs in the page: sample every frame, as numbers with a kind each, the visual
// state of `selector`, its first children, its morph face and a closing ghost.
// Kinds: 'px' (positions, sizes, clip insets), 'ratio' (opacity, scale), 'blur' (px of blur).
const SAMPLER = `(selector, ms) => {
  const absent = () => [['ratio', 0], ['px', 0], ['px', 0], ['px', 0], ['px', 0], ['ratio', 1], ['ratio', 1], ['px', 0], ['px', 0], ['ratio', 0], ['blur', 0], ['px', 0], ['px', 0], ['px', 0], ['px', 0]];
  // An invisible element reads the same as a missing one (a faded face being removed is not motion).
  const look = (el) => {
    if (!el || !el.isConnected) return absent();
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return absent();
    const r = el.getBoundingClientRect();
    const m = new DOMMatrixReadOnly(s.transform === 'none' ? undefined : s.transform);
    const blur = Number((s.filter.match(/blur\\(([\\d.]+)px\\)/) || [0, 0])[1]);
    const inset = (s.clipPath.match(/-?[\\d.]+/g) || []).map(Number).concat([0, 0, 0, 0]).slice(0, 4);
    const shown = 1;
    return [['ratio', shown], ['px', r.x], ['px', r.y], ['px', r.width], ['px', r.height], ['ratio', m.a], ['ratio', m.d], ['px', m.e], ['px', m.f], ['ratio', Number(s.opacity) * shown], ['blur', blur], ...inset.map((v) => ['px', v])];
  };
  const slots = (list) => Array.from({ length: 4 }, (_, i) => look(list[i])).flat();
  const samples = [];
  const start = performance.now();
  window.__mkSamplerStart = start;
  const frame = () => {
    const el = document.querySelector(selector);
    const ghost = document.querySelector('[data-mk-ghost]');
    const face = el && el.querySelector('.mk-morph-face, .mk-liquid');
    const values = [...look(el), ...slots(el ? [...el.children] : []), ...look(face), ...look(ghost), ...slots(ghost ? [...ghost.children] : [])];
    samples.push([performance.now() - start, values.map(([, v]) => v)]);
    window.__mkKinds = values.map(([k]) => k);
    if (performance.now() - start < ms) requestAnimationFrame(frame);
    else window.__mkSamples = samples;
  };
  window.__mkSamples = null;
  requestAnimationFrame(frame);
}`;

/** What the eye reads as "still moving": 1 px, 1 % of opacity or scale, half a pixel of blur. */
const TOLERANCES = { px: 1, ratio: 0.01, blur: 0.5 };
const differs = (a, b, kinds) => a.some((value, i) => Math.abs(value - b[i]) > TOLERANCES[kinds[i]]);

const results = [];
try {
  await waitFor(`http://127.0.0.1:${PORT}/`);
  const targets = await (await waitFor(`http://127.0.0.1:${CDP}/json`)).json();
  const ws = new WebSocket(targets.find((target) => target.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const n = ++id;
      pending.set(n, (message) => (message.error ? reject(new Error(`${method}: ${message.error.message}`)) : resolve(message.result)));
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });

  const click = async (selector) => {
    const box = await evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x, y: box.y });
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1 });
  };
  const escape = async () => {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  };

  /** Start sampling, act, and read first change / settled relative to the action. */
  const measure = async (selector, act, ms = 1400) => {
    // The sampler starts first; the action's time is read in the page right before it.
    await evaluate(`(${SAMPLER})(${JSON.stringify(selector)}, ${ms})`);
    await sleep(150);
    await evaluate('window.__mkActAt = performance.now()');
    await act();
    await sleep(ms + 200);
    const { samples, kinds, actAt, sampleStart } = await evaluate(
      '({ samples: window.__mkSamples, kinds: window.__mkKinds, actAt: window.__mkActAt, sampleStart: window.__mkSamplerStart })',
    );
    // Sample times are relative to the sampler start; find the action among them.
    const offset = actAt - sampleStart;
    const t0 = Math.max(1, samples.findIndex(([t]) => t >= offset));
    const base = samples[t0 - 1][1];
    const end = samples[samples.length - 1][1];
    let first = null;
    let settled = null;
    for (let i = t0; i < samples.length; i++) {
      if (first === null && differs(samples[i][1], base, kinds)) first = samples[i][0] - offset;
      // Settled: from here on every frame stays within tolerance of the final state.
      if (differs(samples[i][1], end, kinds)) settled = samples[i + 1] ? samples[i + 1][0] - offset : samples[i][0] - offset;
    }
    return { first: first === null ? null : Math.round(first), settled: settled === null ? null : Math.round(settled) };
  };

  const go = async (page) => {
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/${page}` });
    await sleep(2200);
  };

  await go('dialog');
  const dialogSel = '#demo-crear dialog';
  results.push(['Diálogo: abrir', await measure(dialogSel, () => click('[data-mk-open="demo-crear"]')), stepbro('tasks-create-open', 147, 565)]);
  results.push(['Diálogo: cerrar', await measure(dialogSel, () => click('#demo-crear [data-mk-part="close"]')), stepbro('tasks-create-close', 52, 544)]);
  results.push(['Diálogo líquido: abrir', await measure('#demo-liquido dialog', () => click('[data-mk-open="demo-liquido"]'), 1600), null]);
  results.push(['Diálogo líquido: cerrar', await measure('#demo-liquido dialog', () => escape(), 1600), null]);

  await go('menu');
  results.push(['Menú: abrir', await measure('#demo-opciones dialog', () => click('[data-mk-open="demo-opciones"]')), stepbro('money-options-open', 175, 364)]);
  results.push(['Menú: cerrar', await measure('#demo-opciones dialog', () => escape()), stepbro('money-options-close', 66, 182)]);

  await go('toast');
  results.push(['Toast desde botón', await measure('.mk-toast', () => click('#toast-origin'), 1600), null]);

  ws.close();
} finally {
  browser.kill();
  server.kill();
  if (process.platform === 'win32') {
    try {
      execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: 'ignore' });
    } catch {
      /* already gone */
    }
  }
  await sleep(500);
  rmSync(profile, { recursive: true, force: true });
}

const pad = (text, width) => String(text).padEnd(width);
const span = (value) => (value && value.first !== null ? `${value.first} → ${value.settled} ms` : '—');
console.log(`\n${pad('Interacción', 26)}${pad('motion-kit', 20)}${pad('Stepbro', 20)}Asentado vs Stepbro`);
console.log('(el líquido y el toast con origen terminan con su limpieza de seguridad de 1.1 s; los resortes reposan antes)');
for (const [name, ours, theirs] of results) {
  let verdict = '';
  if (theirs && ours.settled !== null) {
    // Both are measured from the click; Stepbro's first change also carries its framework's render latency,
    // so the fair comparison is when the motion has settled.
    const delta = ours.settled - theirs.settled;
    verdict = `${delta >= 0 ? '+' : ''}${delta} ms${Math.abs(delta) > TOLERANCE ? '  ← fuera de ±80 ms' : '  ok'}`;
  }
  console.log(`${pad(name, 26)}${pad(span(ours), 20)}${pad(span(theirs), 20)}${verdict}`);
}
