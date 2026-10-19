// Build the package and the playground, serve it, and screenshot every recipe page
// with a headless Chromium (Edge/Chrome) over CDP: 1440 and 390 px, plus one pass
// with prefers-reduced-motion and one in dark mode. Output: screens/*.png
//
// Browser: MK_BROWSER=<path> or the first Edge/Chrome/Chromium found.
import { spawn, execSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const OUT = join(ROOT, 'screens');
const PORT = 4399;
const CDP = 9399;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const candidates = [
  process.env.MK_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);
const browserPath = candidates.find((path) => existsSync(path));
if (!browserPath) throw new Error('No Chromium-based browser found. Set MK_BROWSER.');

execSync('pnpm build', { cwd: ROOT, stdio: 'inherit' });
execSync('pnpm --filter playground build', { cwd: ROOT, stdio: 'inherit' });

const registry = JSON.parse(readFileSync(join(ROOT, 'packages/motion-kit/registry.json'), 'utf8'));
const pages = ['', 'design', ...Object.keys(registry.entries), 'stretch-footer/react'];

const server = spawn('pnpm', ['--filter', 'playground', 'preview', '--port', String(PORT), '--host', '127.0.0.1'], {
  cwd: ROOT,
  shell: true,
  stdio: 'ignore',
});
const profile = mkdtempSync(join(tmpdir(), 'mk-screens-'));
const browser = spawn(browserPath, [
  '--headless=new',
  `--remote-debugging-port=${CDP}`,
  `--user-data-dir=${profile}`,
  '--hide-scrollbars',
  '--no-first-run',
  'about:blank',
]);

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

async function connect() {
  const targets = await (await waitFor(`http://127.0.0.1:${CDP}/json`)).json();
  const page = targets.find((target) => target.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    } else if (message.method === 'Runtime.exceptionThrown') {
      errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    } else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      errors.push(message.params.args.map((arg) => arg.value ?? arg.description).join(' '));
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const n = ++id;
      pending.set(n, (message) => (message.error ? reject(new Error(`${method}: ${message.error.message}`)) : resolve(message.result)));
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  await send('Page.enable');
  await send('Runtime.enable');
  return { send, errors, close: () => ws.close() };
}

try {
  await waitFor(`http://127.0.0.1:${PORT}/`);
  const cdp = await connect();
  mkdirSync(OUT, { recursive: true });
  const passes = [
    { width: 1440, height: 900, reduce: false, suffix: '1440' },
    { width: 390, height: 844, reduce: false, suffix: '390' },
    { width: 1440, height: 900, reduce: true, suffix: '1440-reduced' },
    { width: 1440, height: 900, reduce: false, dark: true, suffix: '1440-dark' },
  ];
  for (const pass of passes) {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: pass.width, height: pass.height, deviceScaleFactor: 1, mobile: pass.width < 600 });
    await cdp.send('Emulation.setEmulatedMedia', {
      features: [
        { name: 'prefers-reduced-motion', value: pass.reduce ? 'reduce' : 'no-preference' },
        { name: 'prefers-color-scheme', value: pass.dark ? 'dark' : 'light' },
      ],
    });
    for (const page of pages) {
      await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/${page}` });
      await sleep(2500);
      if (page.startsWith('stretch-footer')) {
        await cdp.send('Runtime.evaluate', { expression: 'scrollTo(0, document.documentElement.scrollHeight)' });
        await sleep(1500);
      }
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
      const file = `${(page || 'index').replace('/', '-')}-${pass.suffix}.png`;
      writeFileSync(join(OUT, file), Buffer.from(data, 'base64'));
      console.log(`screens/${file}`);
    }
  }
  if (cdp.errors.length) {
    console.error('\nPage errors:\n' + cdp.errors.join('\n'));
    process.exitCode = 1;
  }
  cdp.close();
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
