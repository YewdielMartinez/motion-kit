import { gsap, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { inert, type Instance } from '../../core/types';
import { press } from '../../motion/micro';
import { createScrollArea } from '../scroll-area/engine';
import { languageFamily, renderCode } from './highlight';

/*
 * Code block: <pre><code> with optional title/language header, line numbers and
 * a copy button. Code is always text (textContent), so markup-looking strings
 * show as code. Copy writes the exact string with the Clipboard API and reports
 * success or failure in a polite status; on failure the code is selected so it
 * can be copied by hand. A copy that finishes after destroy changes nothing.
 * Long lines scroll under the kit's scroll-area bar, light on the dark editor.
 * Parts (made when absent): pre > code, [data-mk-code-copy], [data-mk-code-status].
 */

export interface CodeBlockOptions {
  /** The code; omitted, the text already in <code> is used (and read at copy time). */
  code?: string;
  language?: string;
  title?: string;
  lineNumbers?: boolean;
  /** Colour the syntax (default: when the language is supported). */
  highlight?: boolean;
  /** 1-based lines to mark. */
  highlightLines?: number[];
  copyLabel?: string;
  copiedLabel?: string;
  errorLabel?: string;
  onCopy?: (ok: boolean) => void;
}

export interface CodeBlockInstance extends Instance {
  setCode(code: string): void;
  /** Copy the code; resolves true when the clipboard took it. */
  copy(): Promise<boolean>;
  readonly code: string;
}

const COPY_ICON =
  '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/></svg>';
const FEEDBACK_MS = 2000;

/**
 * New code flows in line by line: opacity, blur 12 and an 8 px drop through the
 * --mk-line-y custom property (no measured transform, so the newline text nodes
 * between lines never move). Capped at 40 lines so long files stay quick.
 */
export function flowLines(root: Element | null) {
  if (!root || reduced()) return null;
  registerMotion();
  const lines = [...root.querySelectorAll('[data-mk-code-line]')].slice(0, 40);
  if (!lines.length) return null;
  return gsap.fromTo(
    lines,
    { opacity: 0, filter: 'blur(12px)', '--mk-line-y': '-8px' },
    { opacity: 1, filter: 'blur(0px)', '--mk-line-y': '0px', duration: 0.4, ease: 'power2.out', stagger: 0.015, clearProps: 'opacity,filter,--mk-line-y' },
  );
}

/** Line count of a code string (a final newline does not open a line). */
export const codeLines = (code: string) => Math.max(1, code.replace(/\n$/, '').split('\n').length);

export function createCodeBlock(root: HTMLElement | null, options: CodeBlockOptions = {}): CodeBlockInstance {
  if (!root) return inert({ setCode() {}, copy: async () => false, code: '' });
  registerMotion();
  const scope = createScope();
  const copyLabel = options.copyLabel ?? 'Copiar';
  const copiedLabel = options.copiedLabel ?? 'Copiado';
  const errorLabel = options.errorLabel ?? 'No se pudo copiar';
  const made = <K extends keyof HTMLElementTagNameMap>(tag: K, place: (element: HTMLElementTagNameMap[K]) => void) => {
    const element = document.createElement(tag);
    place(element);
    scope.add(() => element.remove());
    return element;
  };

  let pre = root.querySelector('pre');
  if (!pre) pre = made('pre', (element) => root.append(element));
  let code = pre.querySelector('code');
  if (!code) code = made('code', (element) => pre!.append(element));
  const authoredText = code.textContent ?? '';
  let owned = false;
  let text = authoredText;
  /** From now on the engine writes the text (and puts the authored one back on destroy). */
  const own = () => {
    if (owned) return;
    owned = true;
    scope.add(() => (code!.textContent = authoredText));
  };
  if (options.code !== undefined) {
    own();
    text = options.code;
  }

  // The editor bar: three quiet dots, the file name, the language and the copy button.
  let header = root.querySelector<HTMLElement>('[data-mk-code-header]');
  if (!header) {
    header = made('div', (element) => root.prepend(element));
    header.dataset.mkCodeHeader = '';
    const dots = document.createElement('span');
    dots.dataset.mkCodeDots = '';
    dots.setAttribute('aria-hidden', 'true');
    dots.append(document.createElement('i'), document.createElement('i'), document.createElement('i'));
    header.append(dots);
    const name = document.createElement('span');
    name.dataset.mkCodeTitle = '';
    name.textContent = options.title ?? '';
    header.append(name);
    if (options.language) {
      const language = document.createElement('span');
      language.dataset.mkCodeLanguage = '';
      language.textContent = options.language;
      header.append(language);
    }
  }
  if (!root.querySelector('[data-mk-code-copy]')) {
    const button = made('button', (element) => (header ?? root).append(element));
    button.type = 'button';
    button.dataset.mkCodeCopy = '';
    button.innerHTML = `${COPY_ICON}<span data-mk-code-copy-text>${copyLabel.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)}</span>`;
  }
  for (const button of root.querySelectorAll<HTMLButtonElement>('button[data-mk-code-copy]')) if (!button.hasAttribute('type')) scope.attr(button, 'type', 'button');
  let status = root.querySelector<HTMLElement>('[data-mk-code-status]');
  if (!status) {
    status = made('span', (element) => root.append(element));
    status.dataset.mkCodeStatus = '';
    status.className = 'mk-sr-only';
    status.setAttribute('role', 'status');
  } else if (!status.matches('output') && !status.hasAttribute('role')) scope.attr(status, 'role', 'status');
  const statusText = status.textContent;
  scope.add(() => (status!.textContent = statusText));

  // Long lines scroll: the region takes keyboard focus so it can be scrolled.
  if (!pre.hasAttribute('tabindex')) scope.attr(pre, 'tabindex', '0');
  if (options.language) scope.attr(root, 'data-mk-language', options.language);
  if (options.lineNumbers) scope.attr(root, 'data-mk-line-numbers', '');
  scope.attr(root, 'data-mk-ready', '');
  // The <pre> is already the keyboard's way in; the bar follows it under the header.
  const area = createScrollArea(root, { viewport: pre, focusable: false, decorative: true });
  scope.add(() => area.destroy());

  // A framework that already rendered the lines owns them; the engine only copies.
  const prerendered = Boolean(code.querySelector('[data-mk-code-line]'));
  /** Text given through setCode while a framework renders the lines. */
  let given: string | null = null;
  const highlight = !prerendered && (options.highlight ?? languageFamily(options.language) !== 'plain');
  if (highlight) own();
  const render = () => {
    if (highlight) renderCode(code!, text, options.language, options.highlightLines);
    else if (owned) code!.textContent = text;
  };
  render();
  const effects = new Set<gsap.core.Animation>();
  const keep = (animation: gsap.core.Animation | null) => {
    if (!animation) return;
    effects.add(animation);
    // Finished ones leave as new ones arrive: the animation's own onComplete stays untouched.
    for (const effect of effects) if (effect.totalProgress() === 1) effects.delete(effect);
  };
  scope.add(() => {
    for (const effect of effects) effect.kill();
    effects.clear();
  });
  /** The copy button springs to the width of its new label (Melonmind's playful curve). */
  const resize = (change: () => void) => {
    const buttons = [...root.querySelectorAll<HTMLElement>('[data-mk-code-copy]')];
    const before = buttons.map((button) => button.getBoundingClientRect().width);
    change();
    if (reduced()) return;
    buttons.forEach((button, i) => {
      const after = button.getBoundingClientRect().width;
      if (!before[i] || !after || Math.abs(after - before[i]!) < 1) return;
      keep(gsap.fromTo(button, { width: before[i] }, { width: after, duration: 0.45, ease: EASE.playful, clearProps: 'width' }));
    });
  };

  let attempt = 0;
  const feedback = (ok: boolean) => {
    // The button shows the outcome too (CSS reads data-mk-feedback) and springs to its width.
    const labels = [...root.querySelectorAll<HTMLElement>('[data-mk-code-copy-text]')];
    resize(() => {
      scope.attr(root, 'data-mk-copied', ok ? '' : null);
      scope.attr(root, 'data-mk-copy-error', ok ? null : '');
      for (const label of labels) scope.attr(label, 'data-mk-feedback', ok ? copiedLabel : errorLabel);
    });
    for (const button of root.querySelectorAll('[data-mk-code-copy]')) keep(press(button));
    status!.textContent = ok ? copiedLabel : errorLabel;
    const mine = attempt;
    scope.timeout(() => {
      if (mine !== attempt) return;
      resize(() => {
        scope.attr(root, 'data-mk-copied', null);
        scope.attr(root, 'data-mk-copy-error', null);
        for (const label of labels) scope.attr(label, 'data-mk-feedback', null);
      });
    }, FEEDBACK_MS);
  };
  const selectCode = () => {
    const selection = typeof getSelection === 'function' ? getSelection() : null;
    if (!selection) return;
    const range = document.createRange();
    range.selectNodeContents(code!);
    selection.removeAllRanges();
    selection.addRange(range);
  };
  const current = () => given ?? (owned ? text : ((code!.isConnected ? code : root.querySelector('code'))?.textContent ?? ''));

  const copy = async () => {
    if (scope.disposed) return false;
    const mine = ++attempt;
    const value = current();
    let ok = false;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(value);
      ok = true;
    } catch {
      ok = false;
    }
    // Destroyed (or a newer copy started) meanwhile: leave the DOM alone.
    if (scope.disposed) return false;
    if (mine !== attempt) return ok;
    feedback(ok);
    if (!ok) selectCode();
    options.onCopy?.(ok);
    root.dispatchEvent(new CustomEvent('mk:copy', { bubbles: true, detail: { ok, code: value } }));
    return ok;
  };

  // Delegated: a framework may replace the button.
  scope.on(root, 'click', (event) => {
    const button = (event.target as Element | null)?.closest('[data-mk-code-copy]');
    if (button && root.contains(button)) void copy();
  });

  return {
    setCode(next) {
      if (scope.disposed) return;
      // Framework-rendered lines: only the text to copy changes.
      if (prerendered) {
        given = String(next);
        return;
      }
      own();
      const changed = text !== String(next);
      text = String(next);
      render();
      if (changed && highlight) keep(flowLines(code));
    },
    copy,
    get code() {
      return current();
    },
    destroy: () => scope.dispose(),
  };
}
