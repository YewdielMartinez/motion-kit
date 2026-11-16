import { MkElement, defineElement, type OptionType } from '../../elements/base';
import { createAiMascot, type AiMascotInstance, type AiMascotOptions, type AiMascotState } from './engine';

/** What a removed attribute goes back to. */
const DEFAULTS: Record<string, Partial<AiMascotOptions>> = {
  state: { state: 'idle' },
  level: { level: 0 },
  size: { size: null },
  character: { character: 'jelly' },
  palette: { palette: null },
  colors: { colors: null },
  wobble: { wobble: 1 },
  glow: { glow: 1 },
  speed: { speed: 1 },
  interactive: { interactive: false },
  follow: { follow: true },
  blink: { blink: true },
  labels: { labels: {} },
};

/**
 * <mk-ai-mascot class="mk-ai-mascot" state="thinking" size="96" palette="candy" interactive></mk-ai-mascot>
 * character="jelly" (default) | "blob"; palette="aurora|candy|citrus|ocean|ember|theme"; wobble, glow, speed.
 * Every attribute changes the running mascot in place: the pose retargets, it never restarts.
 * element.setLevel(n) / element.poke(). Emits mk:state ({state, previous}) and mk:poke ({state}).
 */
export class MkAiMascotElement extends MkElement<AiMascotInstance> {
  static options: Record<string, OptionType> = {
    state: 'string',
    level: 'number',
    size: 'number',
    character: 'string',
    palette: 'string',
    colors: 'json',
    wobble: 'number',
    glow: 'number',
    speed: 'number',
    interactive: 'boolean',
    follow: 'boolean',
    blink: 'boolean',
    labels: 'json',
  };

  protected create(options: Record<string, unknown>) {
    return createAiMascot(this, options as AiMascotOptions);
  }

  attributeChangedCallback(name: string, previous: string | null, next: string | null) {
    if (previous === next || !this.instance || !(name in DEFAULTS)) return;
    const value = (this.options as Record<string, unknown>)[name];
    this.instance.set(value === undefined ? DEFAULTS[name]! : ({ [name]: value } as AiMascotOptions));
  }

  get state(): AiMascotState {
    return this.instance?.state ?? 'idle';
  }

  set state(next: AiMascotState) {
    this.setAttribute('state', next);
  }

  get level() {
    return this.instance?.level ?? 0;
  }

  /** The level (0…1) without touching the attribute: call it every frame if you like. */
  setLevel(level: number) {
    this.instance?.setLevel(level);
  }

  poke() {
    this.instance?.poke();
  }
}

export const defineAiMascot = () => defineElement('mk-ai-mascot', MkAiMascotElement);
