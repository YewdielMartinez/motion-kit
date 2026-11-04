import { useEffect, useRef, useState } from 'react';
import { PillButton, Toolbar, BidirectionalSlider, OrbitMenu, VoiceDots } from '@yewdiel21/motion-kit/react';
import type { VoiceDotsInstance, VoiceState } from '@yewdiel21/motion-kit';
import { DemoIcon, tools, actions } from './demo-icons';
import './new-demos.css';

export type ControlDemoName = 'pill-button' | 'toolbar' | 'bidirectional-slider' | 'orbit-menu' | 'voice-dots';
const titles: Record<ControlDemoName, string> = { 'pill-button': 'Una pequeña invitación', toolbar: 'Cambia de herramienta', 'bidirectional-slider': 'Encuentra tu punto', 'orbit-menu': 'Todo parte del centro', 'voice-dots': 'Una voz, cuatro puntos' };
const states: VoiceState[] = ['idle', 'listening', 'thinking', 'speaking'];
const stateLabels = ['En espera', 'Escuchando', 'Pensando', 'Hablando'];

function VoiceDemo() {
  const [state, setState] = useState<VoiceState>('idle');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [message, setMessage] = useState('Prueba los estados o conecta tu micrófono.');
  const [pending, setPending] = useState(false);
  const dots = useRef<VoiceDotsInstance | null>(null);
  const active = useRef(true);
  const microphone = useRef<MediaStream | null>(null);
  useEffect(() => { active.current = true; return () => { active.current = false; microphone.current?.getTracks().forEach(t => t.stop()); }; }, []);
  useEffect(() => {
    if (state !== 'listening' || stream) return;
    const timer = setInterval(() => dots.current?.setLevel([0, 1, 2, 3].map(i => .12 + .7 * Math.abs(Math.sin(Date.now() / 420 + i)))), 80);
    return () => clearInterval(timer);
  }, [state, stream]);
  const toggleMic = async () => {
    if (stream) { stream.getTracks().forEach(t => t.stop()); microphone.current = null; setStream(null); setState('idle'); setMessage('Micrófono desconectado.'); return; }
    setPending(true);
    try {
      const source = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!active.current) { source.getTracks().forEach(t => t.stop()); return; }
      microphone.current = source; setStream(source); setState('listening'); setMessage('El movimiento sigue el nivel real de tu voz.');
    } catch { if (active.current) setMessage('No se pudo activar el micrófono. Puedes probar los estados de demostración.'); }
    finally { if (active.current) setPending(false); }
  };
  return <><div className="mk-showcase__voice"><VoiceDots state={state} source={stream} instanceRef={dots} size={15} /></div>
    <div className="mk-showcase__tabs" aria-label="Estado de voz">{states.map((value, i) => <button key={value} aria-pressed={state === value} onClick={() => setState(value)}>{stateLabels[i]}</button>)}</div>
    <button className="mk-showcase__button" disabled={pending} onClick={() => void toggleMic()}>{pending ? 'Conectando…' : stream ? 'Desconectar micrófono' : 'Usar micrófono'}</button><p className="mk-showcase__hint" role="status">{message}</p></>;
}

export default function ControlShowcase({ name }: { name: ControlDemoName }) {
  const [tool, setTool] = useState('pencil');
  const [volume, setVolume] = useState(62);
  const [balance, setBalance] = useState(0);
  const [message, setMessage] = useState('');
  return <article className="mk-showcase"><header><p className="mk-showcase__eyebrow">Pequeños gestos, grandes detalles</p><h3>{titles[name]}</h3></header>
    {name === 'pill-button' && <><div className="mk-showcase__stage"><PillButton onClick={() => setMessage('Vamos a conversar.')}>Haz una pregunta</PillButton><PillButton expand icon={<span className="mk-icon">arrow_forward</span>} onClick={() => setMessage('Tu siguiente proyecto empieza aquí.')}>Empezar un proyecto</PillButton></div><p className="mk-showcase__hint">Pasa el puntero, enfoca con Tab o toca: el fondo se reúne alrededor del icono.</p></>}
    {name === 'toolbar' && <><div className="mk-showcase__tools"><Toolbar aria-label="Herramientas de dibujo" value={tool} onChange={setTool}>{tools.map(t => <button key={t.value} data-mk-tool={t.value} aria-label={t.label}><DemoIcon name={t.value} /></button>)}</Toolbar><div className="mk-showcase__canvas"><DemoIcon name={tool as typeof tools[number]['value']} /><span>{tools.find(t => t.value === tool)?.label}</span></div></div><Toolbar orientation="horizontal" aria-label="Herramientas horizontales" value={tool} onChange={setTool}>{tools.map(t => <button key={t.value} data-mk-tool={t.value} aria-label={t.label}><DemoIcon name={t.value} /></button>)}</Toolbar><p className="mk-showcase__hint">El selector se estira y recupera su forma. También responde a las flechas.</p></>}
    {name === 'bidirectional-slider' && <div className="mk-showcase__audio"><div><p className="mk-showcase__eyebrow">Volumen</p><p className="mk-showcase__value">{volume}%</p><BidirectionalSlider label="Volumen" min={0} max={100} origin={0} value={volume} onInput={setVolume} icons="volume" formatValue={n => `${n}%`} /></div><div><p className="mk-showcase__eyebrow">Balance · izquierda / derecha</p><BidirectionalSlider label="Balance" min={-100} max={100} value={balance} onInput={setBalance} /></div><button className="mk-showcase__button" onClick={() => { setVolume(62); setBalance(0); }}>Restablecer</button></div>}
    {name === 'orbit-menu' && <><div className="mk-showcase__stage mk-showcase__orbit"><OrbitMenu label="Abrir acciones" radius={88} items={actions.map(a => ({ ...a, icon: <DemoIcon name={a.value} /> }))} onSelect={value => setMessage(`${actions.find(a => a.value === value)?.label} seleccionado`)} /></div><p className="mk-showcase__hint">Abre el menú central. Escape o un clic fuera lo cierran.</p></>}
    {name === 'voice-dots' && <VoiceDemo />}
    {name !== 'voice-dots' && <p className="mk-showcase__hint" role="status">{message || '\u00a0'}</p>}
  </article>;
}
