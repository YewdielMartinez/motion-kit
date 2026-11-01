import { useState } from 'react';
import { WaveformPlayer } from '@yewdiel21/motion-kit/react';
import { demoAudio, demoPeaks } from './audio';
import './demo.css';

export default function Demo() {
  const [status, setStatus] = useState('Pulsa reproducir');
  return <article className="audio-demo"><header><p className="audio-demo__eyebrow">Audio · 01</p><h3>Escucha cada pequeño detalle</h3><p className="audio-demo__description">Reproduce, pausa o recorre la onda con el puntero y las flechas. Cambia el ritmo con el control de velocidad.</p></header>
    <div className="audio-demo__player"><WaveformPlayer src={demoAudio} peaks={demoPeaks} label="sonido de prueba sintetizado" onStateChange={state => setStatus(state.status === 'playing' ? 'Reproduciendo' : state.status === 'ended' ? 'Prueba finalizada' : state.status === 'error' ? 'Error al cargar' : state.status === 'paused' ? 'En pausa' : 'Listo para escuchar')} /></div>
    <footer className="audio-demo__foot"><span>Sonido de prueba original sintetizado · sin voz humana</span><span aria-live="polite">{status}</span></footer>
    <p className="audio-demo__description">Los picos vienen preparados para este archivo local; el componente no analiza el audio automáticamente.</p></article>;
}
