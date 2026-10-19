import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '../helpers';
import { media } from '../setup';
import { audioEnergy, chatBackgroundOf, createChat, createChatBackground, gsap } from '../../src';
import { defineElements, type MkChatBackgroundElement, type MkChatElement } from '../../src/elements';

afterEach(() => {
  document.body.innerHTML = '';
  media.reduced = false;
  vi.useRealTimers();
});

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const vars = (el: HTMLElement) =>
  ['--mk-chat-orbit-1', '--mk-chat-orbit-2', '--mk-chat-blob-opacity', '--mk-chat-scale'].map((name) => el.style.getPropertyValue(name));

describe('chat-background', () => {
  test('energy drives the orbits, opacity and scale; destroy restores the element', () => {
    const host = mount('<div class="mk-chat-background"></div>');
    const root = host.firstElementChild as HTMLElement;
    const background = createChatBackground(root);
    expect(vars(root)).toEqual(['10.000s', '15.000s', '0.500', '1.000']);
    expect(root.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('.mk-chat-background__noise')).not.toBeNull();
    expect(chatBackgroundOf(root)).toBe(background);
    background.setEnergy(1);
    expect(vars(root)).toEqual(['6.500s', '10.500s', '0.650', '1.100']);
    background.setScale(2);
    expect(root.style.getPropertyValue('--mk-chat-scale')).toBe('2.200');
    background.destroy();
    expect(host.innerHTML).toBe('<div class="mk-chat-background"></div>');
    expect(chatBackgroundOf(root)).toBeNull();
  });

  test('busy goes to energy 1.6 / scale 1.8 (tweened with motion, at once when reduced)', () => {
    const root = mount('<div></div>').firstElementChild as HTMLElement;
    const background = createChatBackground(root);
    background.busy(true);
    expect(background.energy).toBeLessThan(1.6);
    const tween = gsap.globalTimeline.getChildren(false, true, false).at(-1)!;
    expect(tween.duration()).toBeCloseTo(0.8);
    tween.progress(1);
    expect(background.energy).toBeCloseTo(1.6);
    expect(background.scale).toBeCloseTo(1.8);
    media.reduced = true;
    background.busy(false);
    expect(background.energy).toBe(0);
    expect(background.scale).toBe(1);
    background.destroy();
  });

  test('<mk-chat-background> follows its energy attribute without rebuilding', () => {
    defineElements(['mk-chat-background']);
    const host = mount('<mk-chat-background energy="0.5"></mk-chat-background>');
    const element = host.firstElementChild as MkChatBackgroundElement;
    expect(element.style.getPropertyValue('--mk-chat-orbit-1')).toBe('8.250s');
    const noise = element.querySelector('.mk-chat-background__noise');
    element.setAttribute('energy', '1');
    expect(element.style.getPropertyValue('--mk-chat-orbit-1')).toBe('6.500s');
    expect(element.querySelector('.mk-chat-background__noise')).toBe(noise);
    element.remove();
    expect(element.querySelector('.mk-chat-background__noise')).toBeNull();
  });

  test('audioEnergy reports silence where there is no Web Audio', () => {
    const onEnergy = vi.fn();
    const meter = audioEnergy({} as MediaStream, onEnergy);
    expect(onEnergy).toHaveBeenCalledWith(0);
    expect(() => meter.stop()).not.toThrow();
  });
});

const chatMarkup = `<div class="mk-chat">
  <div data-mk-part="messages"><div data-mk-message data-mk-role="assistant"><span data-mk-text>Hola</span></div></div>
  <form data-mk-part="composer">
    <textarea data-mk-part="input"></textarea>
    <div data-mk-part="buttons"><button type="button" data-mk-part="mic">mic</button><button type="submit" data-mk-part="send">enviar</button></div>
  </form>
</div>`;

const setup = (options: Parameters<typeof createChat>[1] = {}) => {
  const host = mount(chatMarkup);
  const root = host.firstElementChild as HTMLElement;
  const chat = createChat(root, options);
  return { host, root, chat, input: root.querySelector('textarea')!, list: root.querySelector<HTMLElement>('[data-mk-part="messages"]')! };
};

describe('chat engine', () => {
  test('the list is a polite log; history stays still; new bubbles enter on their own', async () => {
    const { root, chat, list } = setup();
    expect(list.getAttribute('role')).toBe('log');
    expect(list.getAttribute('aria-live')).toBe('polite');
    const history = list.firstElementChild as HTMLElement;
    expect(gsap.getTweensOf(history)).toHaveLength(0);
    const added = chat.add('user', 'hola que tal');
    expect(added.dataset.mkRole).toBe('user');
    expect(added.textContent).toBe('hola que tal');
    // A bubble appended by anyone (here, the app) is animated by the observer.
    const own = document.createElement('div');
    own.setAttribute('data-mk-message', '');
    own.dataset.mkRole = 'assistant';
    own.innerHTML = '<span data-mk-text>respuesta propia</span>';
    list.append(own);
    await flush();
    expect(gsap.getTweensOf(added).length).toBeGreaterThan(0);
    expect(gsap.getTweensOf(own).length).toBeGreaterThan(0);
    expect(root.hasAttribute('data-mk-ready')).toBe(true);
    chat.destroy();
  });

  test('"Pensando…" waits 500 ms, then the reply takes its place with a morph', () => {
    vi.useFakeTimers();
    const { chat, list } = setup({ labels: { thinking: 'Un momento' } });
    chat.pending();
    vi.advanceTimersByTime(499);
    expect(list.querySelector('[data-mk-pending]')).toBeNull();
    vi.advanceTimersByTime(1);
    const placeholder = list.querySelector<HTMLElement>('[data-mk-pending]')!;
    expect(placeholder.textContent).toBe('Un momento');
    expect(placeholder.getAttribute('data-flip-id')).toBe('mk-chat-pending');
    const reply = chat.reply('Listo, ya está');
    expect(placeholder.isConnected).toBe(false);
    expect(list.lastElementChild).toBe(reply);
    expect(reply.getAttribute('data-flip-id')).toBe('mk-chat-pending');
    expect(reply.querySelectorAll('.mk-split-word').length).toBeGreaterThan(0);
    chat.destroy();
  });

  test('a fast answer never shows the placeholder', () => {
    vi.useFakeTimers();
    media.reduced = true;
    const { chat, list } = setup();
    chat.pending();
    vi.advanceTimersByTime(200);
    const reply = chat.reply('rápido');
    vi.advanceTimersByTime(1000);
    expect(list.querySelector('[data-mk-pending]')).toBeNull();
    expect(list.lastElementChild).toBe(reply);
    expect(reply.hasAttribute('data-flip-id')).toBe(false);
    chat.destroy();
  });

  test('Enter sends (mk:send, then onSend) and clears; Shift+Enter does not; mk:send can cancel', () => {
    media.reduced = true;
    const onSend = vi.fn();
    const { root, chat, input } = setup({ onSend });
    const events: string[] = [];
    root.addEventListener('mk:send', (event) => events.push((event as CustomEvent<{ text: string }>).detail.text));
    const press = (shiftKey = false) => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', shiftKey, bubbles: true, cancelable: true }));
    input.value = '  hola  ';
    press(true);
    expect(onSend).not.toHaveBeenCalled();
    press();
    expect(events).toEqual(['hola']);
    expect(onSend).toHaveBeenCalledWith('hola');
    expect(input.value).toBe('');
    press();
    expect(onSend).toHaveBeenCalledTimes(1);
    const veto = (event: Event) => event.preventDefault();
    root.addEventListener('mk:send', veto);
    input.value = 'no';
    root.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(input.value).toBe('no');
    root.removeEventListener('mk:send', veto);
    root.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(onSend).toHaveBeenLastCalledWith('no');
    chat.destroy();
  });

  test('recording, confirm and destroy', () => {
    vi.useFakeTimers();
    const { root, chat, list, input } = setup();
    chat.setRecording(true);
    const mic = root.querySelector('[data-mk-part="mic"]')!;
    expect(mic.hasAttribute('data-mk-recording')).toBe(true);
    chat.setRecording(false);
    expect(mic.hasAttribute('data-mk-recording')).toBe(false);
    const bar = document.createElement('div');
    bar.textContent = '¿Borro la tarea?';
    root.append(bar);
    chat.confirm(bar);
    expect(bar.querySelectorAll('.mk-split-word')).toHaveLength(3);
    chat.setRecording(true);
    chat.pending();
    vi.advanceTimersByTime(500);
    chat.destroy();
    expect(list.hasAttribute('role')).toBe(false);
    expect(list.hasAttribute('aria-live')).toBe(false);
    expect(list.querySelector('[data-mk-pending]')).toBeNull();
    expect(mic.hasAttribute('data-mk-recording')).toBe(false);
    expect(input.style.height).toBe('');
    expect(root.hasAttribute('data-mk-ready')).toBe(false);
  });

  test('without a messages part it warns and stays inert', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const chat = createChat(mount('<div></div>').firstElementChild as HTMLElement);
    expect(() => chat.pending()).not.toThrow();
    chat.destroy();
    warn.mockRestore();
  });
});

describe('<mk-chat>', () => {
  test('builds its list and composer around the history, and gives it back on removal', () => {
    media.reduced = true;
    defineElements(['mk-chat']);
    const host = mount(
      '<mk-chat background mic placeholder="Pregunta"><div data-mk-message data-mk-role="assistant"><span data-mk-text>Hola</span></div></mk-chat>',
    );
    const element = host.firstElementChild as MkChatElement;
    const list = element.querySelector('[data-mk-part="messages"]')!;
    expect(list.querySelector('[data-mk-message]')!.textContent).toBe('Hola');
    expect(element.firstElementChild!.localName).toBe('mk-chat-background');
    expect(element.querySelector('textarea')!.placeholder).toBe('Pregunta');
    expect(element.querySelector('[data-mk-part="mic"]')!.getAttribute('aria-label')).toBe('Micrófono');
    element.add('user', 'una pregunta');
    expect(list.children).toHaveLength(2);
    const sent = vi.fn();
    element.addEventListener('mk:send', sent);
    const input = element.querySelector('textarea')!;
    input.value = 'algo';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    expect(sent).toHaveBeenCalledTimes(1);
    element.remove();
    expect(element.querySelector('[data-mk-part]')).toBeNull();
    expect(element.querySelector('mk-chat-background')).toBeNull();
    expect([...element.children].map((child) => child.textContent)).toEqual(['Hola', 'una pregunta']);
  });
});
