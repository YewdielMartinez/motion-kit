import { gsap, Flip, EASE, registerMotion } from '../../core/gsap';
import { reduced } from '../../core/reduced';
import { createScope } from '../../core/scope';
import { splitWords } from '../../core/split';
import { TIMING } from '../../core/timing';
import { inert, warnOnce, type Instance } from '../../core/types';
import { enterMessages, fitComposer, scrollToLatest } from '../../motion/chat';
import { flowIn } from '../../motion/flow';
import { iconSvg } from '../icons';

/*
 * Stepbro's PrettyChat: new bubbles grow from their speaker's side while their
 * words rise (enterMessages); the conversation scrolls to the newest one
 * (0.35 s). A "Pensando…" placeholder shows only if the answer takes more than
 * 500 ms, and then morphs (Flip, 0.7 s, no scaling of the text) into the reply.
 * The composer grows with its text (0.18 s, from 64 px); Enter sends.
 * Parts: [data-mk-part] messages, composer, input, mic, send.
 * Messages: [data-mk-message] with data-mk-role="user|assistant|system" and a [data-mk-text].
 */

export type ChatRole = 'user' | 'assistant' | 'system';

export interface ChatLabels {
  thinking?: string;
}

export interface ChatOptions {
  /** Animate the messages already there when the chat starts (default: no, history stays still). */
  animateExisting?: boolean;
  /** Clear the input after sending (default). */
  clearOnSend?: boolean;
  labels?: ChatLabels;
  onSend?: (text: string) => void;
}

export interface ChatInstance extends Instance {
  /** Append a plain-text message (vanilla convenience); it enters on its own. */
  add(role: ChatRole, text: string): HTMLElement;
  /** Show the thinking placeholder after 500 ms (a fast answer never shows it). */
  pending(): void;
  /** Add the answer: it morphs out of the placeholder if that was showing, else it enters. */
  reply(message: HTMLElement | string): HTMLElement;
  /** A confirmation bar flows in and its words rise. */
  confirm(bar: HTMLElement): void;
  setRecording(on: boolean): void;
  scrollToLatest(): void;
  /** Mark a message as already shown (a framework animates it itself). */
  adopt(message: Element): void;
  readonly messages: HTMLElement;
}

const MESSAGE = '[data-mk-message]';
/** data-flip-id of the thinking placeholder; a framework's own placeholder must carry it. */
export const PENDING_ID = 'mk-chat-pending';
const part = (root: HTMLElement, name: string) => root.querySelector<HTMLElement>(`[data-mk-part="${name}"]`);

/** The thinking placeholder's geometry, taken before the DOM changes (for frameworks). */
export const capturePending = (placeholder: Element | null) => {
  registerMotion();
  return placeholder ? Flip.getState(placeholder) : null;
};

/** Morph a captured placeholder into the reply (after the DOM shows the reply). */
export function morphPendingToReply(state: ReturnType<typeof Flip.getState> | null, reply: HTMLElement, scroller?: HTMLElement | null) {
  registerMotion();
  if (!state || reduced()) {
    if (!reduced()) enterMessages([reply]);
    return null;
  }
  const text = reply.querySelector<HTMLElement>('[data-mk-text], .message-text');
  if (text) text.style.width = `${text.getBoundingClientRect().width}px`;
  // Flip pairs the reply with the placeholder by this id (the placeholder carries it too).
  reply.setAttribute('data-flip-id', PENDING_ID);
  const words = text && !text.querySelector('table, pre') ? splitWords(text) : null;
  if (words?.parts.length) {
    gsap.fromTo(
      words.parts,
      { y: 16, autoAlpha: 0, filter: 'blur(6px)' },
      {
        y: 0,
        autoAlpha: 1,
        filter: 'blur(0px)',
        duration: TIMING.word,
        ease: 'back.out(1)',
        stagger: TIMING.wordStagger,
        clearProps: 'transform,opacity,visibility,filter',
        onComplete: () => words.revert(),
      },
    );
  }
  return Flip.from(state, {
    targets: reply,
    duration: TIMING.bubble,
    scale: false,
    ease: EASE.signature,
    onUpdate: () => {
      if (scroller) scroller.scrollTop = scroller.scrollHeight;
    },
    onComplete: () => {
      reply.removeAttribute('data-flip-id');
      if (text) text.style.width = '';
    },
  });
}

/** A message bubble element (plain text). */
export function chatMessage(role: ChatRole, text: string) {
  const message = document.createElement('div');
  message.dataset.mkMessage = '';
  message.dataset.mkRole = role;
  const body = document.createElement('span');
  body.dataset.mkText = '';
  body.textContent = text;
  message.append(body);
  return message;
}

export function createChat(root: HTMLElement | null, options: ChatOptions = {}): ChatInstance {
  const messages = root ? part(root, 'messages') : null;
  if (!root || !messages) {
    warnOnce('chat: needs a [data-mk-part="messages"] container');
    return inert({
      add: () => document.createElement('div'),
      pending() {},
      reply: () => document.createElement('div'),
      confirm() {},
      setRecording() {},
      scrollToLatest() {},
      adopt() {},
      messages: null as unknown as HTMLElement,
    });
  }
  registerMotion();
  const { clearOnSend = true } = options;
  const thinking = options.labels?.thinking ?? 'Pensando...';
  const scope = createScope();
  const composer = part(root, 'composer');
  const input = composer?.querySelector<HTMLTextAreaElement>('[data-mk-part="input"], textarea') ?? null;
  const mic = part(root, 'mic');
  const seen = new WeakSet<Element>();
  let placeholder: HTMLElement | null = null;
  let pendingTimer: ReturnType<typeof setTimeout> | undefined;
  let waiting = false;

  scope.attr(messages, 'role', 'log');
  scope.attr(messages, 'aria-live', 'polite');
  const existing = [...messages.querySelectorAll<HTMLElement>(MESSAGE)];
  if (options.animateExisting) enterMessages(existing);
  for (const message of existing) seen.add(message);

  // New bubbles (from the app, a framework or add()) enter on their own.
  const observer = scope.observe(
    new MutationObserver((records) => {
      const fresh: HTMLElement[] = [];
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof HTMLElement) || !node.matches(MESSAGE) || seen.has(node)) continue;
          seen.add(node);
          fresh.push(node);
        }
      }
      if (!fresh.length) return;
      enterMessages(fresh);
      scrollToLatest(messages);
    }),
  );
  observer.observe(messages, { childList: true });

  const clearPending = () => {
    clearTimeout(pendingTimer);
    pendingTimer = undefined;
    waiting = false;
  };

  const add = (role: ChatRole, text: string) => {
    const message = chatMessage(role, text);
    messages.append(message);
    return message;
  };

  const pending = () => {
    clearPending();
    waiting = true;
    pendingTimer = setTimeout(() => {
      pendingTimer = undefined;
      if (!waiting || placeholder) return;
      placeholder = document.createElement('div');
      placeholder.dataset.mkMessage = '';
      placeholder.dataset.mkRole = 'assistant';
      placeholder.dataset.mkPending = '';
      placeholder.setAttribute('data-flip-id', PENDING_ID);
      placeholder.innerHTML = `<span class="mk-chat__thinking">${iconSvg('sparkle', 18)}<span></span></span>`;
      placeholder.querySelector('span span')!.textContent = thinking;
      seen.add(placeholder);
      messages.append(placeholder);
      enterMessages([placeholder]);
      scrollToLatest(messages);
    }, TIMING.chat.pendingDelayMs);
  };

  const reply = (content: HTMLElement | string) => {
    const message = typeof content === 'string' ? chatMessage('assistant', content) : content;
    clearPending();
    seen.add(message);
    const was = placeholder;
    placeholder = null;
    if (was?.isConnected) {
      const state = capturePending(was);
      was.replaceWith(message);
      morphPendingToReply(state, message, messages);
    } else {
      if (!message.isConnected) messages.append(message);
      enterMessages([message]);
      scrollToLatest(messages);
    }
    return message;
  };

  const confirm = (bar: HTMLElement) => {
    if (reduced()) return;
    flowIn(bar);
    const words = splitWords(bar);
    if (!words.parts.length) return;
    gsap.fromTo(
      words.parts,
      { y: 16, autoAlpha: 0, filter: 'blur(6px)' },
      {
        y: 0,
        autoAlpha: 1,
        filter: 'blur(0px)',
        duration: TIMING.word,
        ease: 'back.out(1)',
        stagger: TIMING.chat.confirmWordStagger,
        clearProps: 'transform,opacity,visibility,filter',
        onComplete: () => words.revert(),
      },
    );
  };

  const send = () => {
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;
    const allowed = root.dispatchEvent(new CustomEvent('mk:send', { bubbles: true, cancelable: true, detail: { text } }));
    if (!allowed) return;
    options.onSend?.(text);
    if (clearOnSend) {
      input.value = '';
      fitComposer(input);
    }
  };

  if (input) {
    scope.on(input, 'input', () => fitComposer(input));
    scope.on(input, 'keydown', (event) => {
      const key = event as KeyboardEvent;
      if (key.key !== 'Enter' || key.shiftKey || key.isComposing) return;
      event.preventDefault();
      send();
    });
  }
  if (composer) {
    scope.on(composer, 'submit', (event) => {
      event.preventDefault();
      send();
    });
    const sendButton = part(root, 'send');
    if (sendButton && !composer.matches('form')) scope.on(sendButton, 'click', send);
  }
  scope.add(() => {
    clearPending();
    placeholder?.remove();
    placeholder = null;
  });
  if (input) fitComposer(input);
  root.dataset.mkReady = '';

  return {
    add,
    pending,
    reply,
    confirm,
    setRecording(on: boolean) {
      if (mic) scope.attr(mic, 'data-mk-recording', on ? '' : null);
    },
    scrollToLatest: () => scrollToLatest(messages),
    adopt: (message: Element) => seen.add(message),
    messages,
    destroy() {
      scope.dispose();
      if (input) input.style.removeProperty('height');
      delete root.dataset.mkReady;
    },
  };
}
