import { speak, type Speech } from '../voice-aura/speech';
import type { MascotState } from './content';

export interface TurnHooks {
  state(next: MascotState): void;
  level(value: number): void;
  /** The reply so far, word by word. */
  text(sofar: string): void;
  /** The turn ended: back at rest. */
  done(): void;
}

const WORD_MS = 190;
const THINK_MS = 1100;
const TYPE_MS = 1500;
const HAPPY_MS = 1500;

/** One fictional answer: thinking → typing → speaking → happy → idle. Nothing is sent anywhere. */
export function runTurn(reply: string, hooks: TurnHooks) {
  const timers = new Set<ReturnType<typeof setTimeout>>();
  let speech: Speech | null = null;
  const after = (ms: number, fn: () => void) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };

  const words = reply.split(' ');
  hooks.state('thinking');
  after(THINK_MS, () => {
    hooks.state('typing');
    after(TYPE_MS, () => {
      hooks.state('speaking');
      speech = speak(hooks.level, {
        duration: words.length * WORD_MS,
        onEnd: () => {
          speech = null;
          hooks.state('happy');
          after(HAPPY_MS, () => {
            hooks.state('idle');
            hooks.done();
          });
        },
      });
      words.forEach((_, i) => after(i * WORD_MS, () => hooks.text(words.slice(0, i + 1).join(' '))));
    });
  });

  return {
    cancel() {
      timers.forEach(clearTimeout);
      timers.clear();
      speech?.stop();
      speech = null;
    },
  };
}
