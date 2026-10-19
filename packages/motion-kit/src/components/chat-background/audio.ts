/*
 * Microphone energy for the chat background (Stepbro's analyser): FFT 256,
 * smoothing .3, −90…−10 dB; the lowest 40 % of the bins, ×3, clamped to 1, with
 * attack .8 and release .15. The caller passes a MediaStream it already has
 * permission for: this never asks for the microphone.
 */

export interface AudioEnergy {
  stop(): void;
}

export function audioEnergy(
  stream: MediaStream,
  onEnergy: (energy: number) => void,
  { fftSize = 256, smoothing = 0.3 }: { fftSize?: number; smoothing?: number } = {},
): AudioEnergy {
  const AudioCtor = (globalThis as { AudioContext?: typeof AudioContext }).AudioContext;
  if (!AudioCtor) {
    onEnergy(0);
    return { stop() {} };
  }
  const context = new AudioCtor();
  const analyser = context.createAnalyser();
  analyser.fftSize = fftSize;
  analyser.smoothingTimeConstant = smoothing;
  analyser.minDecibels = -90;
  analyser.maxDecibels = -10;
  const input = context.createMediaStreamSource(stream);
  input.connect(analyser);
  const bins = new Uint8Array(analyser.frequencyBinCount);
  let energy = 0;
  let frame = 0;
  let stopped = false;
  const tick = () => {
    if (stopped) return;
    analyser.getByteFrequencyData(bins);
    const count = Math.ceil(bins.length * 0.4);
    let sum = 0;
    for (let i = 0; i < count; i++) sum += bins[i] ?? 0;
    const target = Math.min(((sum / (count * 255)) * 3), 1);
    energy += (target - energy) * (target > energy ? 0.8 : 0.15);
    onEnergy(energy);
    frame = requestAnimationFrame(tick);
  };
  tick();
  return {
    stop() {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(frame);
      input.disconnect();
      void context.close();
      onEnergy(0);
    },
  };
}
