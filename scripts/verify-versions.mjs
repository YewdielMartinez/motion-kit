import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = resolve(root, 'apps/playground/dist');
const output = join(root, 'screens', 'versions');
const browserPath = [process.env.MK_BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/chromium', '/usr/bin/google-chrome'].find((path) => path && existsSync(path));
assert(browserPath, 'Set MK_BROWSER to a Chromium executable');
assert(existsSync(join(dist, 'index.html')), 'Build the playground first');
mkdirSync(output, { recursive: true });
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const file = resolve(dist, `.${pathname.endsWith('/') ? pathname + 'index.html' : extname(pathname) ? pathname : pathname + '/index.html'}`);
  if (!file.startsWith(dist + sep) || !existsSync(file)) { response.writeHead(404).end(); return; }
  response.setHeader('Content-Type', mime[extname(file)] ?? 'application/octet-stream');
  response.end(readFileSync(file));
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const port = server.address().port;
const profile = mkdtempSync(join(tmpdir(), 'mk-versions-'));
const browser = spawn(browserPath, ['--headless=new', '--remote-debugging-port=9498', `--user-data-dir=${profile}`, '--no-first-run', '--enable-unsafe-swiftshader', 'about:blank'], { windowsHide: true, stdio: 'ignore' });
const delay = (ms) => new Promise((done) => setTimeout(done, ms));
let socket;
let passed = 0;
const check = (value, message) => { assert(value, message); passed++; };
try {
  let target;
  for (let attempt = 0; attempt < 100; attempt++) {
    try { target = (await (await fetch('http://127.0.0.1:9498/json')).json()).find((page) => page.type === 'page'); } catch {}
    if (target) break;
    await delay(100);
  }
  assert(target, 'Chromium did not start');
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((done) => socket.addEventListener('open', done, { once: true }));
  let sequence = 0;
  const pending = new Map();
  const errors = [];
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id) { pending.get(message.id)?.(message); pending.delete(message.id); }
    else if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') errors.push(message.params.args.map((argument) => argument.value ?? argument.description).join(' '));
  });
  const send = (method, params = {}) => new Promise((done, reject) => {
    const identifier = ++sequence;
    const timer = setTimeout(() => { pending.delete(identifier); reject(new Error(`CDP timeout: ${method}`)); }, 20000);
    pending.set(identifier, (message) => { clearTimeout(timer); if (message.error) reject(new Error(message.error.message)); else done(message.result); });
    socket.send(JSON.stringify({ id: identifier, method, params }));
  });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  };
  await send('Page.enable');
  await send('Runtime.enable');
  const visit = async (name, width = 1440, reduced = false) => {
    errors.length = 0;
    await send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: width < 680 });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }] });
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/${name}/` });
    let mounted = false;
    for (let attempt = 0; attempt < 80; attempt++) {
      mounted = await evaluate(`document.readyState === 'complete' && document.querySelector('astro-island')?.hasAttribute('ssr') === false`);
      if (mounted) break;
      await delay(100);
    }
    check(mounted, `${name}: React hydrated`);
    await delay(300);
    const overflow = await evaluate(`({ width: document.documentElement.scrollWidth, viewport: innerWidth, elements: [...document.querySelectorAll('body *')].filter(element => element.getBoundingClientRect().right > innerWidth + 1).slice(0, 6).map(element => ({ tag:element.tagName, class:element.className, width:element.getBoundingClientRect().width })) })`);
    check(overflow.width <= overflow.viewport + 1, `${name}: no page overflow at ${width}: ${JSON.stringify(overflow)}`);
  };
  const screenshot = async (name) => {
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(output, `${name}.png`), Buffer.from(shot.data, 'base64'));
  };
  for (const name of ['ticket-menu', 'infinite-reel', 'repel-bento', 'rotator', 'drag-ruler', 'dock-pill', 'liquid-blend', 'matcap', 'shader-grain', 'shader-blur']) {
    await visit(name);
    if (name === 'ticket-menu') {
      await evaluate(`document.querySelector('#vanilla [data-mk-open]').click()`);
      await delay(1150);
      check(await evaluate(`document.querySelector('#vanilla dialog').open && document.activeElement.matches('[data-mk-item]')`), 'ticket opens with focus');
      await screenshot(name);
      await evaluate(`document.querySelector('#vanilla [data-mk-item]').click()`);
      await delay(650);
      check(await evaluate(`!document.querySelector('#vanilla dialog').open && document.querySelector('#vanilla [data-out]').textContent.includes('peliculas')`), 'ticket selects and closes');
    } else if (name === 'drag-ruler') {
      check(await evaluate(`(() => { const sliders = [...document.querySelectorAll('[role=slider]')]; sliders.forEach(slider => slider.dispatchEvent(new KeyboardEvent('keydown', {key:'Home', bubbles:true}))); return sliders.length === 2 && sliders.every(slider => slider.getAttribute('aria-valuenow') === '0'); })()`), 'both rulers respond to keyboard');
      await delay(200);
      check(await evaluate(`[...document.querySelectorAll('.mk-drag-ruler__track')].every(track => Math.abs(new DOMMatrix(getComputedStyle(track).transform).m41 + 3) < 1)`), 'ruler visual position agrees with its value');
    } else if (name === 'repel-bento') {
      await delay(1700);
      await evaluate(`document.querySelector('.mk-repel-bento').children[0].dispatchEvent(new PointerEvent('pointerenter'))`);
      await delay(500);
      check(await evaluate(`new DOMMatrix(getComputedStyle(document.querySelector('.mk-repel-bento').children[1]).transform).m41 > 5`), 'bento neighbours move away from the hovered card');
    } else if (name === 'dock-pill') {
      check(await evaluate(`(() => { const docks = [...document.querySelectorAll('.mk-dock-pill')]; docks.forEach(dock => dock.querySelectorAll('button')[1].click()); return docks.length === 2 && docks.every(dock => dock.querySelectorAll('button')[1].getAttribute('aria-current') === 'page'); })()`), 'both dock pills select');
    } else if (name === 'rotator') {
      check(await evaluate(`(() => { document.querySelector('[data-next]').click(); document.querySelector('.panel:not(#vanilla) .row button:last-child').click(); return [...document.querySelectorAll('.mk-rotator')].every(rotator => !rotator.children[1].hidden); })()`), 'both rotators change manually');
    } else if (name === 'infinite-reel') {
      await evaluate(`document.querySelector('.mk-infinite-reel').dispatchEvent(new WheelEvent('wheel', {deltaY:200, cancelable:true}))`);
      await delay(200);
      check(await evaluate(`document.querySelector('[data-mk-reel-track]').style.transform !== 'translateX(0px)'`), 'reel moves with inertia');
    } else if (['liquid-blend', 'matcap', 'shader-grain', 'shader-blur'].includes(name)) {
      check(await evaluate(`(() => { const canvases = [...document.querySelectorAll('.shader-stage canvas')]; return canvases.length === 2 && canvases.every(canvas => !canvas.hidden && canvas.width > 100 && canvas.getContext('webgl').getError() === 0); })()`), `${name}: both shaders compile and upload textures`);
      check(await evaluate(`(() => { document.querySelector('[data-shader-amount]').dispatchEvent(new Event('input', {bubbles:true})); const canvas = document.querySelector('.shader-stage canvas'); const gl = canvas.getContext('webgl'); const pixel = new Uint8Array(4); gl.readPixels(canvas.width/2|0, canvas.height/2|0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); return pixel[3] > 0 && pixel[0]+pixel[1]+pixel[2] > 0; })()`), `${name}: GPU produces visible pixels`);
    }
    if (name !== 'ticket-menu') await screenshot(name);
    check(errors.length === 0, `${name}: ${errors.join('\n')}`);
    await visit(name, 390, true);
    if (name === 'infinite-reel') check(await evaluate(`document.querySelectorAll('[data-mk-reel-copy]').length === 0`), 'reduced reel has no clones');
    if (name === 'repel-bento') check(await evaluate(`[...document.querySelectorAll('.mk-repel-bento > *')].every(item => !item.style.transform)`), 'reduced bento stays still');
    await screenshot(`${name}-mobile-reduced`);
    check(errors.length === 0, `${name} mobile/reduced: ${errors.join('\n')}`);
  }
  for (const name of ['island', 'card-dock', 'snap-strip', 'fill-text', 'particle-hero']) {
    await visit(name);
    check(errors.length === 0, `v0.7 ${name}: ${errors.join('\n')}`);
  }
  console.log(`${passed} browser checks passed; screenshots: screens/versions/`);
} finally {
  socket?.close();
  browser.kill();
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
  await Promise.race([new Promise((done) => browser.once('exit', done)), delay(3000)]);
  if (resolve(profile).startsWith(resolve(tmpdir()) + sep) && basename(profile).startsWith('mk-versions-')) {
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
  }
}
