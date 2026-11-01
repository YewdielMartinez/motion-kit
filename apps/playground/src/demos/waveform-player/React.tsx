import { useState } from 'react';
import { WaveformPlayer } from '@yewdiel21/motion-kit/react';
import { demoAudio, demoPeaks } from './audio';
import './demo.css';

export default function Demo() {
  const [status, setStatus] = useState('Pulsa reproducir');
  return <article className="audio-demo"><header><p className="audio-demo__eyebrow">Audio · 01</p><h3>Un momento para ti</h3><p className="audio-demo__description">Una pausa breve. Recorre el sonido, cambia el ritmo y vuelve a escucharlo.</p></header>
    <div className="audio-demo__player"><WaveformPlayer src={demoAudio} peaks={demoPeaks} label="sonido de prueba sintetizado" onStateChange={state => setStatus(state.status === 'playing' ? 'Reproduciendo' : state.status === 'ended' ? 'Prueba finalizada' : state.status === 'error' ? 'Error al cargar' : state.status === 'paused' ? 'En pausa' : 'Listo para escuchar')} /></div>
    <footer className="audio-demo__foot"><span>Sonido de prueba original sintetizado · sin voz humana</span><span aria-live="polite">{status}</span></footer>
</article>;
}
