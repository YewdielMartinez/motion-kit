import { MkElement, defineElement, type OptionType } from '../../elements/base';
import type { Instance } from '../../core/types';
import { iconSvg } from '../icons';
import { defineChatBackground } from '../chat-background/element';
import { createChat, type ChatInstance, type ChatRole } from './engine';

/**
 * <mk-chat placeholder="Escribe un mensaje..." [background] [mic] [animate-existing]>
 *   (optional) your own [data-mk-part="messages"] / composer markup
 * </mk-chat>
 * Empty, it builds the messages list and the composer. Listen to `mk:send`
 * (detail.text) and answer with `element.reply(text)` after `element.pending()`.
 */
export class MkChatElement extends MkElement<Instance> {
  static options: Record<string, OptionType> = {
    placeholder: 'string',
    background: 'boolean',
    mic: 'boolean',
    animateExisting: 'boolean',
    thinking: 'string',
  };

  chat: ChatInstance | null = null;

  protected create(options: Record<string, unknown>): Instance {
    const made: Element[] = [];
    if (!this.querySelector('[data-mk-part="messages"]')) {
      if (options.background && !this.querySelector('.mk-chat-background, mk-chat-background')) {
        defineChatBackground();
        const background = document.createElement('mk-chat-background');
        this.prepend(background);
        made.push(background);
      }
      const messages = document.createElement('div');
      messages.dataset.mkPart = 'messages';
      // Messages written inside the element (history) move into the list.
      messages.append(...[...this.children].filter((child) => child.matches('[data-mk-message]')));
      const composer = document.createElement('form');
      composer.dataset.mkPart = 'composer';
      const input = document.createElement('textarea');
      input.dataset.mkPart = 'input';
      input.rows = 1;
      input.placeholder = (options.placeholder as string | undefined) ?? 'Escribe un mensaje...';
      input.setAttribute('aria-label', input.placeholder);
      const buttons = document.createElement('div');
      buttons.dataset.mkPart = 'buttons';
      if (options.mic) {
        const mic = document.createElement('button');
        mic.type = 'button';
        mic.dataset.mkPart = 'mic';
        mic.setAttribute('aria-label', 'Micrófono');
        mic.innerHTML = iconSvg('mic', 22);
        buttons.append(mic);
      }
      const send = document.createElement('button');
      send.type = 'submit';
      send.dataset.mkPart = 'send';
      send.setAttribute('aria-label', 'Enviar');
      send.innerHTML = iconSvg('send', 22);
      buttons.append(send);
      composer.append(input, buttons);
      this.append(messages, composer);
      made.push(messages, composer);
    }
    const chat = createChat(this, {
      animateExisting: Boolean(options.animateExisting),
      labels: { thinking: options.thinking as string | undefined },
    });
    this.chat = chat;
    return {
      destroy: () => {
        chat.destroy();
        const messages = made.find((node) => node instanceof HTMLElement && node.dataset.mkPart === 'messages');
        if (messages) this.append(...[...messages.children]);
        for (const node of made) node.remove();
        this.chat = null;
      },
    };
  }

  add(role: ChatRole, text: string) {
    return this.chat?.add(role, text);
  }

  pending() {
    this.chat?.pending();
  }

  reply(message: HTMLElement | string) {
    return this.chat?.reply(message);
  }

  setRecording(on: boolean) {
    this.chat?.setRecording(on);
  }
}

export const defineChat = () => defineElement('mk-chat', MkChatElement);
