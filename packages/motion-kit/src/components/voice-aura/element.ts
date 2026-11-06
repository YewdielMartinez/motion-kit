import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createVoiceAura, type VoiceAuraConnectOptions, type VoiceAuraInstance, type VoiceAuraOptions, type VoiceAuraState } from './engine';

/** What a removed attribute goes back to (attribute names are single words, so they match the options). */
const DEFAULTS: Required<VoiceAuraOptions> = {
  state: 'idle',
  level: 0,
  speed: 1,
  expressiveness: 0.6,
  intensity: 1,
  height: null,
  colors: null,
  visible: true,
};

/**
 * <mk-voice-aura class="mk-voice-aura" state="listening" speed="1" expressiveness="0.6"></mk-voice-aura>
 * Inside a positioned container (a chat): a colour field rising from its bottom edge.
 * Every attribute changes the running aura in place (the audio it follows stays).
 * element.connectMicrophone() / connect(stream) / connectElement(audio) / setLevel(n).
 * Emits mk:state ({state, previous}), mk:audio ({connected, kind}) and mk:error ({error}).
 */
export class MkVoiceAuraElement extends MkElement<VoiceAuraInstance> {
  static options: Record<string, OptionType> = {
    state: 'string',
    level: 'number',
    speed: 'number',
    expressiveness: 'number',
    intensity: 'number',
    height: 'string',
    colors: 'json',
    visible: 'boolean',
  };

  protected create(options: Record<string, unknown>) {
    return createVoiceAura(this, options as VoiceAuraOptions);
  }

  /** Attributes flow into the running aura instead of recreating it; a removed one goes back to its default. */
  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance) return;
    const o = this.options as VoiceAuraOptions;
    const key = name as keyof VoiceAuraOptions;
    if (!(key in DEFAULTS)) return;
    this.instance.set({ [key]: o[key] ?? DEFAULTS[key] });
  }

  get state(): VoiceAuraState {
    return this.instance?.state ?? 'idle';
  }

  set state(next: VoiceAuraState) {
    this.setAttribute('state', next);
  }

  get level() {
    return this.instance?.level ?? 0;
  }

  /** The level (0…1) without touching the attribute: call it every frame if you like. */
  setLevel(level: number) {
    this.instance?.setLevel(level);
  }

  show() {
    this.removeAttribute('visible');
    this.instance?.show();
  }

  hide() {
    this.setAttribute('visible', 'false');
  }

  connect(stream: MediaStream, options?: VoiceAuraConnectOptions) {
    return this.instance?.connect(stream, options) ?? Promise.resolve();
  }

  connectMicrophone(constraints?: MediaTrackConstraints | boolean) {
    return this.instance?.connectMicrophone(constraints) ?? Promise.reject(new Error('mk-voice-aura is not connected'));
  }

  connectElement(media: HTMLMediaElement) {
    return this.instance?.connectElement(media) ?? Promise.resolve();
  }

  disconnect() {
    this.instance?.disconnect();
  }
}

export const defineVoiceAura = () => defineElement('mk-voice-aura', MkVoiceAuraElement);
