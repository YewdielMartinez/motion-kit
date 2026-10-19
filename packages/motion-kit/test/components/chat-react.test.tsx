import { afterEach, describe, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { Chat, ChatBackground, useChat } from '../../src/react';
import { media } from '../setup';

afterEach(() => {
  cleanup();
  media.reduced = false;
  vi.useRealTimers();
});

interface Line {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

function Conversation({ lines, pending = false, onSend }: { lines: Line[]; pending?: boolean; onSend?: (text: string) => void }) {
  return (
    <Chat.Root onSend={onSend} labels={{ thinking: 'Pensando' }}>
      <ChatBackground energy={0.5} />
      <Chat.Messages pending={pending}>
        {lines.map((line) => (
          <Chat.Message key={line.id} role={line.role}>
            {line.text}
          </Chat.Message>
        ))}
      </Chat.Messages>
      <Chat.Composer sendLabel="Mandar" />
    </Chat.Root>
  );
}

describe('React chat', () => {
  test('renders the parts, sends with Enter and runs the background', () => {
    const onSend = vi.fn();
    const { container, unmount } = render(<Conversation lines={[{ id: '1', role: 'assistant', text: 'Hola' }]} onSend={onSend} />);
    const root = container.querySelector<HTMLElement>('.mk-chat')!;
    expect(root.hasAttribute('data-mk-ready')).toBe(true);
    expect(container.querySelector('[data-mk-part="messages"]')!.getAttribute('role')).toBe('log');
    expect(container.querySelector('[data-mk-part="send"]')!.getAttribute('aria-label')).toBe('Mandar');
    const background = container.querySelector<HTMLElement>('.mk-chat-background')!;
    expect(background.style.getPropertyValue('--mk-chat-orbit-1')).toBe('8.250s');
    const input = container.querySelector('textarea')!;
    input.value = 'una pregunta';
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSend).toHaveBeenCalledWith('una pregunta');
    unmount();
    expect(root.hasAttribute('data-mk-ready')).toBe(false);
  });

  test('pending shows "Pensando" after 500 ms and the answer morphs out of it', () => {
    vi.useFakeTimers();
    const lines: Line[] = [{ id: '1', role: 'user', text: 'Hola' }];
    const { container, rerender } = render(<Conversation lines={lines} pending />);
    const list = container.querySelector('[data-mk-part="messages"]')!;
    act(() => vi.advanceTimersByTime(499));
    expect(list.querySelector('[data-mk-pending]')).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(list.querySelector('[data-mk-pending]')!.textContent).toBe('Pensando');
    rerender(<Conversation lines={[...lines, { id: '2', role: 'assistant', text: 'Claro que sí' }]} />);
    expect(list.querySelector('[data-mk-pending]')).toBeNull();
    const reply = list.lastElementChild!;
    // jsdom: GSAP shifts the spaces between split words (see cleanLoose); the words are all there.
    expect(reply.textContent!.replace(/\s+/g, '')).toBe('Claroquesí');
    expect(reply.querySelectorAll('.mk-split-word')).toHaveLength(3);
    expect(reply.getAttribute('data-flip-id')).toBe('mk-chat-pending');
  });

  test('a quick answer skips the placeholder; useChat reaches the engine', () => {
    vi.useFakeTimers();
    media.reduced = true;
    let chat: ReturnType<typeof useChat> | null = null;
    function Probe() {
      chat = useChat();
      return null;
    }
    const lines: Line[] = [{ id: '1', role: 'user', text: 'Hola' }];
    const { container, rerender } = render(
      <Chat.Root>
        <Probe />
        <Chat.Messages pending>{null}</Chat.Messages>
      </Chat.Root>,
    );
    act(() => vi.advanceTimersByTime(200));
    rerender(
      <Chat.Root>
        <Probe />
        <Chat.Messages>
          {lines.map((line) => (
            <Chat.Message key={line.id} role={line.role}>
              {line.text}
            </Chat.Message>
          ))}
        </Chat.Messages>
      </Chat.Root>,
    );
    act(() => vi.advanceTimersByTime(1000));
    expect(container.querySelector('[data-mk-pending]')).toBeNull();
    expect(chat!.current).not.toBeNull();
    expect(() => chat!.current!.scrollToLatest()).not.toThrow();
  });
});
