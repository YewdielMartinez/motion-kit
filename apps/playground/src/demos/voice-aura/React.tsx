import { useEffect, useRef, useState } from 'react';
import { RangeSlider, VoiceAura, useTabs } from '@yewdiel21/motion-kit/react';
import { press, shake, type VoiceAuraInstance, type VoiceAuraState } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import { LINES, MIC_DENIED, PALETTES, SPECTRUM, STATES, STATUS } from './content';
import { speak, type Speech } from './speech';
import './demo.css';

export default function Demo() {
  const custom = useCustomize();
  const aura = useRef<VoiceAuraInstance | null>(null);
  const speech = useRef<Speech | null>(null);
  const statesRef = useRef<HTMLDivElement>(null);
  const paletteRef = useRef<HTMLDivElement>(null);
  const syncing = useRef(false);
  const [state, setState] = useState<VoiceAuraState>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [mic, setMic] = useState<'off' | 'asking' | 'on'>('off');
  const [speed, setSpeed] = useState(1);
  const [expressiveness, setExpressiveness] = useState(0.6);
  const [spectrum, setSpectrum] = useState(false);
  const micOn = useRef(false);

  // The page's «Personalizar» panel moves the same values.
  useEffect(() => {
    if (typeof custom.speed === 'number') setSpeed(custom.speed);
    if (typeof custom.expressiveness === 'number') setExpressiveness(custom.expressiveness);
  }, [custom.speed, custom.expressiveness]);

  const stopSpeech = () => {
    speech.current?.stop();
    speech.current = null;
  };
  const stopMic = () => {
    if (!micOn.current) return;
    micOn.current = false;
    // The aura asked for the microphone, so disconnect() also stops its tracks.
    aura.current?.disconnect();
    setMic('off');
  };
  const show = (next: VoiceAuraState, text: string | null = null) => {
    setState(next);
    setMessage(text);
  };
  const preview = (next: VoiceAuraState) => {
    stopSpeech();
    if (next !== 'listening') stopMic();
    show(next);
    const setLevel = (level: number) => aura.current?.setLevel(level);
    if (next === 'speaking') speech.current = speak(setLevel);
    else if (next === 'listening' && !micOn.current) speech.current = speak(setLevel, { energy: 0.7 });
  };

  const states = useTabs(statesRef, {
    onSelect: (index) => {
      if (!syncing.current) preview(STATES[index]!.value);
    },
  });
  useTabs(paletteRef, { onSelect: (index) => setSpectrum(PALETTES[index]!.value === 'spectrum') });
  const select = (next: VoiceAuraState) => {
    syncing.current = true;
    states.current?.select(STATES.findIndex((item) => item.value === next));
    syncing.current = false;
  };

  useEffect(() => () => stopSpeech(), []);

  const toggleMic = async (button: HTMLButtonElement) => {
    if (mic === 'asking') return;
    press(button);
    if (micOn.current) {
      stopMic();
      select('idle');
      show('idle');
      return;
    }
    stopSpeech();
    setMic('asking');
    try {
      await aura.current?.connectMicrophone();
      micOn.current = true;
      setMic('on');
      select('listening');
      show('listening');
    } catch {
      setMic('off');
      shake(button);
      select('idle');
      show('idle', MIC_DENIED);
    }
  };

  const live = state === 'listening' || state === 'speaking';
  return (
    <div className="aura-demo" data-state={state} data-error={message ? '' : undefined}>
      <section className="aura-demo__stage" aria-label="Asistente de voz">
        <VoiceAura
          data-customize-target=""
          instanceRef={aura}
          state={state}
          speed={speed}
          expressiveness={expressiveness}
          intensity={typeof custom.intensity === 'number' ? custom.intensity : undefined}
          level={typeof custom.level === 'number' && !live ? custom.level : undefined}
          colors={spectrum ? SPECTRUM : undefined}
        />
        <div className="aura-demo__head">
          <p className="aura-demo__eyebrow">Asistente</p>
          <p className="aura-demo__status" role="status">
            {message ?? STATUS[state]}
          </p>
        </div>
        <p className="aura-demo__line">{LINES[state]}</p>
        <div className="aura-demo__dock">
          <button
            type="button"
            className="aura-demo__mic"
            aria-pressed={mic === 'on'}
            aria-busy={mic === 'asking' || undefined}
            aria-label="Micrófono"
            onClick={(event) => void toggleMic(event.currentTarget)}
          >
            <span className="mk-icon" aria-hidden="true">
              mic
            </span>
          </button>
        </div>
      </section>

      <div className="aura-demo__controls">
        <div className="aura-demo__row">
          <div ref={statesRef} className="mk-segmented" aria-label="Probar un estado">
            {STATES.map((item, i) => (
              <button key={item.value} type="button" data-mk-tab aria-selected={i === 0 ? 'true' : undefined}>
                {item.label}
              </button>
            ))}
            <span data-mk-indicator />
          </div>
          <div ref={paletteRef} className="mk-segmented" aria-label="Colores">
            {PALETTES.map((item, i) => (
              <button key={item.value} type="button" data-mk-tab aria-selected={i === 0 ? 'true' : undefined}>
                {item.label}
              </button>
            ))}
            <span data-mk-indicator />
          </div>
        </div>
        <div className="aura-demo__sliders">
          <div className="aura-demo__field">
            <span className="aura-demo__label" aria-hidden="true">
              Velocidad
            </span>
            <RangeSlider min={0} max={3} step={0.1} value={speed} label="Velocidad" onInput={(value) => setSpeed(value as number)} />
          </div>
          <div className="aura-demo__field">
            <span className="aura-demo__label" aria-hidden="true">
              Expresividad
            </span>
            <RangeSlider min={0} max={1} step={0.05} value={expressiveness} label="Expresividad" onInput={(value) => setExpressiveness(value as number)} />
          </div>
        </div>
        <p className="aura-demo__note">El micrófono se analiza en tu navegador (nada sale de él). «Habla» y «Escucha» sin micrófono usan una voz simulada.</p>
      </div>
    </div>
  );
}
