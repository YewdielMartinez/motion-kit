'use client';

import {
  Component,
  createContext,
  useContext,
  useRef,
  type ContextType,
  type HTMLAttributes,
  type MutableRefObject,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { useIsomorphicLayoutEffect, useLatest } from '../../react/use-recipe';
import { MkIcon } from '../icon';
import { TIMING } from '../../core/timing';
import { PENDING_ID, capturePending, createChat, morphPendingToReply, type ChatInstance, type ChatLabels, type ChatRole } from './engine';

interface ChatContextValue {
  instance: MutableRefObject<ChatInstance | null>;
  labels: ChatLabels;
}

const ChatContext = createContext<ChatContextValue | null>(null);

export interface ChatRootProps extends HTMLAttributes<HTMLDivElement> {
  onSend?: (text: string) => void;
  animateExisting?: boolean;
  labels?: ChatLabels;
  children?: ReactNode;
}

function Root({ onSend, animateExisting, labels = {}, className, children, ...props }: ChatRootProps) {
  const ref = useRef<HTMLDivElement>(null);
  const instance = useRef<ChatInstance | null>(null);
  const send = useLatest(onSend);
  useIsomorphicLayoutEffect(() => {
    const created = createChat(ref.current, { animateExisting, labels, onSend: (text) => send.current?.(text) });
    instance.current = created;
    return () => {
      created.destroy();
      instance.current = null;
    };
    // The engine is created once; callbacks are read through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <ChatContext.Provider value={{ instance, labels }}>
      <div ref={ref} className={['mk-chat', className].filter(Boolean).join(' ')} {...props}>
        {children}
      </div>
    </ChatContext.Provider>
  );
}

export interface ChatMessagesProps {
  /** Waiting for an answer: "Pensando…" shows after 500 ms and morphs into the next assistant message. */
  pending?: boolean;
  children?: ReactNode;
}

interface MessagesState {
  showPending: boolean;
}

type Snapshot = ReturnType<typeof capturePending>;

/**
 * The message list. A class component: only getSnapshotBeforeUpdate can measure
 * the placeholder before React replaces it with the answer.
 */
class Messages extends Component<ChatMessagesProps, MessagesState> {
  static contextType = ChatContext;
  declare context: ContextType<typeof ChatContext>;
  state: MessagesState = { showPending: false };
  private list: HTMLDivElement | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  override componentDidMount() {
    if (this.props.pending) this.wait();
  }

  override componentDidUpdate(previous: ChatMessagesProps, _state: MessagesState, snapshot: Snapshot) {
    if (this.props.pending && !previous.pending) this.wait();
    if (!this.props.pending && previous.pending) {
      clearTimeout(this.timer);
      if (this.state.showPending) this.setState({ showPending: false });
    }
    if (!snapshot || !this.list) return;
    const answers = [...this.list.querySelectorAll<HTMLElement>('[data-mk-message][data-mk-role="assistant"]:not([data-mk-pending])')];
    const reply = answers[answers.length - 1];
    if (!reply) return;
    this.context?.instance.current?.adopt(reply);
    morphPendingToReply(snapshot, reply, this.list);
  }

  override getSnapshotBeforeUpdate(previous: ChatMessagesProps): Snapshot {
    // The answer arrives as `pending` turns off: measure the placeholder while it is still there.
    if (!previous.pending || this.props.pending || !this.state.showPending || !this.list) return null;
    return capturePending(this.list.querySelector('[data-mk-pending]'));
  }

  override componentWillUnmount() {
    clearTimeout(this.timer);
  }

  private wait() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (this.props.pending) this.setState({ showPending: true });
    }, TIMING.chat.pendingDelayMs);
  }

  override render() {
    const thinking = this.context?.labels.thinking ?? 'Pensando...';
    return (
      <div
        ref={(node) => {
          this.list = node;
        }}
        data-mk-part="messages"
      >
        {this.props.children}
        {this.props.pending && this.state.showPending ? (
          <div data-mk-message="" data-mk-role="assistant" data-mk-pending="" data-flip-id={PENDING_ID}>
            <span className="mk-chat__thinking">
              <MkIcon name="sparkle" size={18} />
              <span>{thinking}</span>
            </span>
          </div>
        ) : null}
      </div>
    );
  }
}

export interface ChatMessageProps extends HTMLAttributes<HTMLDivElement> {
  role?: ChatRole;
  children?: ReactNode;
}

function Message({ role = 'assistant', children, ...props }: ChatMessageProps) {
  return (
    <div data-mk-message="" data-mk-role={role} {...props}>
      <div data-mk-text="">{children}</div>
    </div>
  );
}

export interface ChatComposerProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Extra buttons before send (a microphone…). */
  actions?: ReactNode;
  sendLabel?: string;
}

function Composer({ actions, sendLabel = 'Enviar', placeholder = 'Escribe un mensaje...', ...props }: ChatComposerProps) {
  return (
    <form data-mk-part="composer">
      <textarea data-mk-part="input" rows={1} placeholder={placeholder} aria-label={placeholder} {...props} />
      <div data-mk-part="buttons">
        {actions}
        <button type="submit" data-mk-part="send" aria-label={sendLabel}>
          <MkIcon name="send" size={22} />
        </button>
      </div>
    </form>
  );
}

function Confirm({ children, ...props }: HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  const context = useContext(ChatContext);
  useIsomorphicLayoutEffect(() => {
    if (ref.current) context?.instance.current?.confirm(ref.current);
    // Plays once, when the bar appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div ref={ref} data-mk-part="confirm" {...props}>
      {children}
    </div>
  );
}

/**
 * Stepbro's chat: <Chat.Root onSend><ChatBackground /><Chat.Messages pending>{messages.map(m =>
 * <Chat.Message role>)}</Chat.Messages><Chat.Composer /></Chat.Root>.
 */
export const Chat = { Root, Messages, Message, Composer, Confirm };

/** The chat engine of the surrounding <Chat.Root> (setRecording, scrollToLatest…). */
export function useChat() {
  const context = useContext(ChatContext);
  if (!context) throw new Error('useChat() needs a <Chat.Root> above it');
  return context.instance;
}
