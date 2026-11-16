import { createScope } from '../../core/scope';
import { inert, warnOnce } from '../../core/types';
import { createBlob } from './blob';
import { createJelly } from './jelly';
import { AI_MASCOT_CHARACTERS, AI_MASCOT_PALETTES, AI_MASCOT_STATES, type AiMascotCharacter, type AiMascotInstance, type AiMascotOptions, type AiMascotPalette } from './types';

/*
 * AiMascot: one assistant, two characters.
 *
 * `jelly` (default) is a living piece of gelatin: a soft body with a ring of springs for an outline (so a
 * poke, a hop or a change of mood travels through it like a wave), light that flows inside it, a core that
 * glows, motes that drift, orbit and burst, and a face on its own plane that lags behind the body.
 * `blob` is the mochi with ears the kit shipped first, unchanged. Both answer to the same API.
 *
 * This file owns what they share: the choice of character (live: the running one is taken down and the other
 * put up in the same root, with its state and level carried over) and the palette, which is only an
 * attribute (`data-mk-palette`) that the stylesheet turns into colours for light and for dark.
 */

export { AI_MASCOT_CHARACTERS, AI_MASCOT_PALETTES, AI_MASCOT_STATES } from './types';
export type { AiMascotCharacter, AiMascotInstance, AiMascotLabels, AiMascotOptions, AiMascotPalette, AiMascotState } from './types';

const character = (value: unknown): AiMascotCharacter => (AI_MASCOT_CHARACTERS.includes(value as AiMascotCharacter) ? (value as AiMascotCharacter) : 'jelly');
const palette = (value: unknown): AiMascotPalette | null => (AI_MASCOT_PALETTES.includes(value as AiMascotPalette) ? (value as AiMascotPalette) : null);

export function createAiMascot(root: HTMLElement | null, options: AiMascotOptions = {}): AiMascotInstance {
  if (!root) {
    warnOnce('ai-mascot: missing root');
    return inert<AiMascotInstance>({ setState() {}, state: 'idle', setLevel() {}, level: 0, poke() {}, set() {}, character: 'jelly' });
  }
  const scope = createScope();
  let kind = character(options.character);
  let named = palette(options.palette);
  /** What a rebuild needs: every option, kept up to date by set(). */
  const kept: AiMascotOptions = { ...options };
  let rig: AiMascotInstance;

  const dress = () => {
    scope.attr(root, 'data-mk-character', kind);
    // The jelly always wears a palette (aurora unless told otherwise); the blob keeps the theme's chart colours.
    scope.attr(root, 'data-mk-palette', named ?? (kind === 'jelly' ? 'aurora' : null));
  };
  const raise = () => (kind === 'blob' ? createBlob : createJelly)(root, kept);

  dress();
  rig = raise();

  const set = (next: AiMascotOptions) => {
    if (scope.disposed) return;
    const { character: nextCharacter, palette: nextPalette, ...rest } = next;
    Object.assign(kept, rest);
    if ('palette' in next) {
      named = palette(nextPalette);
      kept.palette = named;
    }
    if ('character' in next) {
      const wanted = character(nextCharacter);
      kept.character = wanted;
      if (wanted !== kind) {
        // Same root, other character: it carries on from the same state and the same voice.
        kept.state = rig.state;
        kept.level = rig.level;
        rig.destroy();
        kind = wanted;
        dress();
        rig = raise();
        return;
      }
    }
    dress();
    rig.set(rest);
    if (rest.state !== undefined) kept.state = rest.state;
    if (rest.level !== undefined) kept.level = rest.level;
  };

  return {
    setState: (state) => {
      rig.setState(state);
      if (AI_MASCOT_STATES.includes(state)) kept.state = state;
    },
    get state() {
      return rig.state;
    },
    setLevel: (level) => rig.setLevel(level),
    get level() {
      return rig.level;
    },
    poke: () => rig.poke(),
    set,
    get character() {
      return kind;
    },
    destroy: () => {
      rig.destroy();
      scope.dispose();
    },
  };
}
