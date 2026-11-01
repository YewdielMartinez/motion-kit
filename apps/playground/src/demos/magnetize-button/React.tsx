import { useRef, useState } from 'react';
import { MagnetizeButton } from '@yewdiel21/motion-kit/react';
import type { MagnetizeButtonInstance } from '@yewdiel21/motion-kit';
import './demo.css';
export default function Demo() {
  const [gathered, setGathered] = useState(false);
  const magnet = useRef<MagnetizeButtonInstance>(null);
  return <div className="magnet-demo" data-gathered={String(gathered)}>
    <p>De ideas sueltas a un comienzo</p><h3>Todo empieza por conectar.</h3>
    <div className="magnet-demo__ideas"><span>Una pregunta</span><span>Un boceto</span><span>Una intuición</span></div>
    <div className="magnet-demo__control"><MagnetizeButton label="Reunir ideas ↘" instanceRef={magnet} onAction={() => setGathered(true)} /></div>
    <p aria-live="polite">{gathered ? 'Tres ideas reunidas. Ya tienes un punto de partida.' : 'Acerca el puntero o usa Tab para atraer las partículas.'}</p>
    <button className="magnet-demo__reset" type="button" onClick={() => { setGathered(false); magnet.current?.release(); }}>Soltar las ideas</button>
  </div>;
}
