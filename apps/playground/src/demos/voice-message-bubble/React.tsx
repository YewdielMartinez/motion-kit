import { VoiceMessageBubble } from '@yewdiel21/motion-kit/react';
import { useState } from 'react';
import { demoAudio, demoPeaks } from '../waveform-player/audio';
import '../waveform-player/demo.css';

export default function Demo() {
  const [revision, setRevision] = useState(0);
  return <article className="audio-demo"><header><p className="audio-demo__eyebrow">Conversación · 02</p><h3>Un mensaje que puedes escuchar</h3><p className="audio-demo__description">Dos direcciones, el mismo control: reproduce y busca un momento sin salir de la conversación.</p></header>
    <div className="audio-demo__messages" key={revision}><VoiceMessageBubble src={demoAudio} peaks={demoPeaks} author="Estudio" timestamp="10:42" direction="incoming" label="prueba de sonido entrante" /><VoiceMessageBubble src={demoAudio} peaks={demoPeaks} author="Tú" timestamp="10:43" direction="outgoing" status="read" label="prueba de sonido saliente" /></div>
    <button type="button" className="audio-demo__action" onClick={() => setRevision(value => value + 1)}>Volver a mostrar mensajes ↗</button>
    <footer className="audio-demo__foot"><span>Ambos mensajes usan un sonido de prueba sintetizado · sin voz humana</span><span>Archivo local · 6 s</span></footer></article>;
}
