import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createChatBackground, parseColors, type ChatBackgroundInstance, type ChatBackgroundOptions } from './engine';

/** attribute → option and how to read it. */
const ATTRIBUTES: Record<string, [keyof ChatBackgroundOptions, 'number' | 'string' | 'boolean' | 'colors']> = {
  energy: ['energy', 'number'],
  scale: ['scale', 'number'],
  variant: ['variant', 'string'],
  preset: ['preset', 'string'],
  colors: ['colors', 'colors'],
  blobs: ['blobs', 'number'],
  size: ['size', 'number'],
  blur: ['blur', 'number'],
  intensity: ['intensity', 'number'],
  speed: ['speed', 'number'],
  grain: ['grain', 'boolean'],
  'grain-strength': ['grainStrength', 'number'],
  background: ['background', 'string'],
  interactive: ['interactive', 'boolean'],
  paused: ['paused', 'boolean'],
};

/** A missing or malformed attribute gives the option back to its preset or default (undefined). */
function read(name: string, raw: string | null): unknown {
  const entry = ATTRIBUTES[name];
  if (!entry || raw === null) return undefined;
  const [, type] = entry;
  if (type === 'number') {
    if (raw.trim() === '') return undefined;
    const value = Number(raw);
    return Number.isFinite(value) ? value : undefined;
  }
  if (type === 'boolean') return raw !== 'false';
  if (type === 'colors') return parseColors(raw);
  return raw;
}

/**
 * <mk-chat-background energy="0" variant="aurora" preset="calm" colors="#6750a4, #ffb4a9" blobs="3"
 * size="800" blur="1" intensity="1" speed="1" grain="false" grain-strength=".3" background="#000"
 * interactive paused scale="1"></mk-chat-background> inside any positioned container.
 * Every attribute changes live, in place: the layers are never rebuilt.
 */
export class MkChatBackgroundElement extends MkElement<ChatBackgroundInstance> {
  static options: Record<string, OptionType> = {};
  static get observedAttributes() {
    return Object.keys(ATTRIBUTES);
  }

  protected create() {
    const options: Record<string, unknown> = {};
    for (const [name, [key]] of Object.entries(ATTRIBUTES)) {
      const value = read(name, this.getAttribute(name));
      if (value !== undefined) options[key] = value;
    }
    return createChatBackground(this, options as ChatBackgroundOptions);
  }

  // Energy changes every frame while recording: update the engine instead of rebuilding it.
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    const entry = ATTRIBUTES[name];
    if (!entry) return;
    this.instance.set({ [entry[0]]: read(name, next) } as ChatBackgroundOptions);
  }

  setEnergy(energy: number) {
    this.instance?.setEnergy(energy);
  }

  /** Change options in place (the same as the attributes). */
  set(options: ChatBackgroundOptions) {
    this.instance?.set(options);
  }

  busy(on: boolean) {
    this.instance?.busy(on);
  }
}

export const defineChatBackground = () => defineElement('mk-chat-background', MkChatBackgroundElement);
