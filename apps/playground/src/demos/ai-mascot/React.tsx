import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type FormEvent } from 'react';
import { AiMascot, Select, useTabs } from '@yewdiel21/motion-kit/react';
import { blurIn, press, shake, type AiMascotInstance } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import { speak, type Speech } from '../voice-aura/speech';
import { GREETING, HELLO, ONLINE, PALETTES, PRESENCE, QUESTIONS, REPLIES, SIZES, STATES, STATUS, type MascotState } from './content';
import { runTurn } from './turn';
import './demo.css';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

function Bubble({ role, text }: { role: 'user' | 'assistant'; text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useIsoLayoutEffect(() => {
    blurIn(ref.current, { from: 'soft' });
  }, []);
  return (
    <p ref={ref} className="mascot-demo__bubble" data-role={role}>
      {text}
    </p>
  );
}

export default function Demo() {
  const custom = useCustomize();
  const mascot = useRef<AiMascotInstance | null>(null);
  const assistant = useRef<AiMascotInstance | null>(null);
  const speech = useRef<Speech | null>(null);
  const turn = useRef<ReturnType<typeof runTurn> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const statesRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const sendRef = useRef<HTMLButtonElement>(null);
  const asked = useRef(0);
  const [state, setState] = useState<MascotState>('idle');
  const [talk, setTalk] = useState<MascotState>('idle');
  const [question, setQuestion] = useState(QUESTIONS[0]!);
  const [said, setSaid] = useState('');
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [palette, setPalette] = useState('aurora');
  // The page's «Personalizar» panel wins when it changes the palette.
  const panelPalette = typeof custom.palette === 'string' ? custom.palette : null;
  useEffect(() => {
    if (panelPalette) setPalette(panelPalette);
  }, [panelPalette]);
  const tint = palette as NonNullable<ComponentProps<typeof AiMascot>['palette']>;

  useTabs(statesRef, {
    onSelect: (index) => {
      const next = STATES[index]!.value;
      setState(next);
      speech.current?.stop();
      speech.current = next === 'speaking' || next === 'listening' ? speak((level) => mascot.current?.setLevel(level), { energy: next === 'listening' ? 0.7 : 1 }) : null;
    },
  });

  useEffect(
    () => () => {
      speech.current?.stop();
      turn.current?.cancel();
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const text = question.trim();
    if (!text) {
      shake(formRef.current);
      setTalk('error');
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setTalk((now) => (now === 'error' ? 'idle' : now)), 1400);
      return;
    }
    press(sendRef.current);
    setBusy(true);
    setQuestion('');
    setSaid(text);
    setReply('');
    turn.current = runTurn(REPLIES[asked.current % REPLIES.length]!, {
      state: setTalk,
      level: (level) => assistant.current?.setLevel(level),
      text: setReply,
      done: () => {
        asked.current += 1;
        setBusy(false);
        setQuestion((now) => now || QUESTIONS[asked.current % QUESTIONS.length]!);
      },
    });
  };

  const onType = (value: string) => {
    setQuestion(value);
    if (busy) return;
    // It listens while you write: each key pricks up its ears.
    assistant.current?.setLevel(0.9);
    setTimeout(() => assistant.current?.setLevel(0), 90);
  };

  return (
    <div className="mascot-demo">
      <div className="mascot-demo__top">
        <section className="mascot-demo__stage" aria-label="Mascota">
          <p className="mascot-demo__status" role="status" data-state={state}>
            {STATUS[state]}
          </p>
          <AiMascot
            data-customize-target=""
            instanceRef={mascot}
            state={state}
            size={typeof custom.size === 'number' ? custom.size : 148}
            level={typeof custom.level === 'number' ? custom.level : undefined}
            interactive={typeof custom.interactive === 'boolean' ? custom.interactive : true}
            follow={typeof custom.follow === 'boolean' ? custom.follow : true}
            blink={typeof custom.blink === 'boolean' ? custom.blink : true}
            character={custom.character === 'blob' ? 'blob' : 'jelly'}
            palette={tint}
            wobble={typeof custom.wobble === 'number' ? custom.wobble : undefined}
            glow={typeof custom.glow === 'number' ? custom.glow : undefined}
            speed={typeof custom.speed === 'number' ? custom.speed : undefined}
          />
          <div className="mascot-demo__palette">
            <Select label="Paleta" size="sm" options={PALETTES.map((item) => ({ ...item }))} value={palette} onChange={setPalette} />
          </div>
          <p className="mascot-demo__hint">Tócala y mira cómo salta</p>
        </section>

        <section className="mascot-demo__card" aria-label="Asistente de ejemplo">
          <div className="mascot-demo__who">
            <AiMascot instanceRef={assistant} state={talk} size={44} palette={tint} />
            <div>
              <p className="mascot-demo__name">Asistente</p>
              <p className="mascot-demo__presence" data-error={talk === 'error' ? '' : undefined}>
                {PRESENCE[talk] ?? ONLINE}
              </p>
            </div>
          </div>
          <div className="mascot-demo__log" aria-live="polite">
            {!said && (
              <p className="mascot-demo__bubble" data-role="assistant">
                {HELLO}
              </p>
            )}
            {said && <Bubble key={said} role="user" text={said} />}
            {reply && <Bubble key={`reply-${said}`} role="assistant" text={reply} />}
          </div>
          <form ref={formRef} className="mascot-demo__composer" onSubmit={onSubmit}>
            <label className="mk-field">
              <span className="mk-sr-only">Mensaje</span>
              <input
                type="text"
                autoComplete="off"
                placeholder="Escribe un mensaje…"
                value={question}
                onChange={(event) => onType(event.target.value)}
                onFocus={() => !busy && setTalk('listening')}
                onBlur={() => !busy && setTalk('idle')}
              />
            </label>
            <button ref={sendRef} type="submit" className="mk-button mk-button--primary mascot-demo__send" aria-label="Enviar" disabled={busy}>
              <span className="mk-icon" aria-hidden="true">
                arrow_upward
              </span>
            </button>
          </form>
        </section>
      </div>

      <div ref={statesRef} className="mk-segmented mascot-demo__states" aria-label="Estado de la mascota">
        {STATES.map((item, i) => (
          <button key={item.value} type="button" data-mk-tab aria-selected={i === 0 ? 'true' : undefined}>
            {item.label}
          </button>
        ))}
        <span data-mk-indicator />
      </div>

      <div className="mascot-demo__sizes" aria-label="Tamaños">
        <div className="mascot-demo__line">
          <AiMascot state={state} size={32} palette={tint} />
          <p className="mascot-demo__bubble" data-role="assistant">
            {GREETING}
          </p>
        </div>
        {SIZES.slice(1).map((size) => (
          <span key={size} className="mascot-demo__size">
            <AiMascot state={state} size={size} palette={tint} />
            {size}
          </span>
        ))}
      </div>
    </div>
  );
}
