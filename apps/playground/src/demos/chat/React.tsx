import { useEffect, useRef, useState } from 'react';
import { Chat, ChatBackground, MkIcon, VoiceAura } from '@yewdiel21/motion-kit/react';
import { audioEnergy, chatBackgroundOf, type AudioEnergy, type VoiceAuraInstance, type VoiceAuraState } from '@yewdiel21/motion-kit';
import { speak, type Speech } from '../voice-aura/speech';
import { SPECTRUM } from '../voice-aura/content';

interface Line {
  id: number;
  role: 'user' | 'assistant' | 'system';
  text: string;
}

const ANSWERS = ['Anotado en tu lista de hoy.', 'Tienes 2 tareas con fecha para mañana.', 'Hecho: la moví al proyecto «Casa».'];
const VOICE: Record<VoiceAuraState, string> = {
  idle: 'Aura en espera',
  listening: 'Micrófono activo: el aura sigue tu voz',
  thinking: 'El asistente está pensando',
  speaking: 'El asistente está respondiendo',
};

export default function Demo() {
  const [lines, setLines] = useState<Line[]>([{ id: 0, role: 'assistant', text: 'Hola desde React. ¿Qué hacemos?' }]);
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [voice, setVoice] = useState<VoiceAuraState>('idle');
  // The microphone's stream drives the aura while it rests; the assistant takes it over while it has the turn.
  const [stream, setStream] = useState<MediaStream | null>(null);
  const next = useRef(1);
  const turn = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const aura = useRef<VoiceAuraInstance | null>(null);
  const speech = useRef<Speech | null>(null);
  const meter = useRef<AudioEnergy | null>(null);

  const stopSpeech = () => {
    speech.current?.stop();
    speech.current = null;
  };
  useEffect(
    () => () => {
      stopSpeech();
      meter.current?.stop();
    },
    [],
  );
  useEffect(() => () => stream?.getTracks().forEach((track) => track.stop()), [stream]);

  const talk = (text: string) => {
    stopSpeech();
    setVoice('speaking');
    // About 15 characters a second, like a voice reading the answer.
    speech.current = speak((level) => aura.current?.setLevel(level), {
      duration: Math.min(9000, 900 + text.length * 62),
      onEnd: () => {
        speech.current = null;
        setVoice('idle');
      },
    });
  };

  const send = (text: string) => {
    setLines((list) => [...list, { id: next.current++, role: 'user', text }]);
    setPending(true);
    stopSpeech();
    setVoice('thinking');
    setTimeout(
      () => {
        const answer = ANSWERS[turn.current++ % ANSWERS.length]!;
        // The reply and pending=false in the same render: the reply morphs out of "Pensando…".
        setLines((list) => [...list, { id: next.current++, role: 'assistant', text: answer }]);
        setPending(false);
        talk(answer);
        if (/borrar/i.test(text)) setConfirming(true);
      },
      200 + Math.random() * 1400,
    );
  };

  const toggleMic = async () => {
    const background = chatBackgroundOf(box.current?.querySelector('.mk-chat-background'));
    if (stream) {
      meter.current?.stop();
      meter.current = null;
      background?.setEnergy(0);
      setStream(null);
      return;
    }
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      meter.current = audioEnergy(mic, (energy) => background?.setEnergy(energy));
      setStream(mic);
    } catch {
      setLines((list) => [...list, { id: next.current++, role: 'system', text: 'No hay micrófono disponible.' }]);
    }
  };

  // At rest with the microphone on, the aura listens; otherwise the assistant's state shows.
  const shown: VoiceAuraState = voice === 'idle' && stream ? 'listening' : voice;
  return (
    <div className="demo-stack">
      <div className="chat-box" ref={box}>
        <Chat.Root onSend={send}>
          <ChatBackground />
          <VoiceAura instanceRef={aura} state={shown} source={shown === 'listening' ? stream : null} height="48%" colors={SPECTRUM} />
          <Chat.Messages pending={pending}>
            {lines.map((line) => (
              <Chat.Message key={line.id} role={line.role}>
                {line.text}
              </Chat.Message>
            ))}
          </Chat.Messages>
          {confirming ? (
            <Chat.Confirm>
              <span>¿Borro la tarea seleccionada?</span>{' '}
              <button type="button" className="mk-button mk-button--primary" onClick={() => setConfirming(false)}>
                Borrar
              </button>{' '}
              <button type="button" className="mk-button mk-button--text" onClick={() => setConfirming(false)}>
                Cancelar
              </button>
            </Chat.Confirm>
          ) : null}
          <Chat.Composer
            actions={
              <button type="button" data-mk-part="mic" aria-label="Micrófono" aria-pressed={Boolean(stream)} data-mk-recording={stream ? '' : undefined} onClick={() => void toggleMic()}>
                <MkIcon name="mic" size={22} />
              </button>
            }
          />
        </Chat.Root>
      </div>
      <p className="out" role="status">
        {VOICE[shown]}
      </p>
    </div>
  );
}
