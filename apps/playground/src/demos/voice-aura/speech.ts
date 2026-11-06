/*
 * A made-up speech envelope for the demos: syllables of 110–280 ms with a
 * quick attack and a slower decay, short gaps inside a word, longer ones
 * between words and the odd breath. It stands in for the level of a real
 * TTS playback (which you would feed with aura.connectElement(audio)).
 */

export interface Speech {
  stop(): void;
}

export interface SpeechOptions {
  /** ms; Infinity talks until stop(). */
  duration?: number;
  /** Peak scale (a whisper ≈ .5). */
  energy?: number;
  onEnd?: () => void;
}

export function speak(onLevel: (level: number) => void, { duration = Infinity, energy = 1, onEnd }: SpeechOptions = {}): Speech {
  let frame = 0;
  let stopped = false;
  const start = performance.now();
  let syllable = { at: 0, length: 0, peak: 0 };
  const plan = (t: number) => {
    const r = Math.random();
    const gap = r < 0.1 ? 260 + Math.random() * 320 : r < 0.38 ? 70 + Math.random() * 90 : 18 + Math.random() * 45;
    syllable = { at: t + gap, length: 110 + Math.random() * 170, peak: (0.42 + Math.random() * 0.58) * energy };
  };
  syllable = { at: 40, length: 160, peak: 0.8 * energy };
  const tick = (now: number) => {
    if (stopped) return;
    const t = now - start;
    if (t >= duration) {
      stopped = true;
      onLevel(0);
      onEnd?.();
      return;
    }
    if (t > syllable.at + syllable.length) plan(t);
    const p = (t - syllable.at) / syllable.length;
    const shape = p < 0 || p > 1 ? 0 : p < 0.22 ? p / 0.22 : Math.pow(1 - (p - 0.22) / 0.78, 1.5);
    // The last 300 ms trail off.
    const tail = Number.isFinite(duration) ? Math.min(1, (duration - t) / 300) : 1;
    onLevel(Math.min(1, (syllable.peak * shape + Math.random() * 0.035) * tail));
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return {
    stop() {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(frame);
      onLevel(0);
    },
  };
}
