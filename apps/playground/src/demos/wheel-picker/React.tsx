import { useState } from 'react';
import { WheelPicker } from '@yewdiel21/motion-kit/react';
import { durations } from './data';
import '../_shared/new-demos.css';
import './demo.css';

export default function Demo() {
  const [value, setValue] = useState('25');
  const [message, setMessage] = useState('Rueda, arrastra o usa las flechas para elegir.');
  return <form className="mk-showcase wheel-demo" onSubmit={event => { event.preventDefault(); setMessage(`Sesión de ${new FormData(event.currentTarget).get('duration')} minutos confirmada.`); }}>
    <header><p className="mk-showcase__eyebrow">Un momento para enfocarte</p><h3>Elige tu ritmo</h3></header>
    <WheelPicker className="wheel-demo__picker" items={durations} value={value} onChange={next => { setValue(next); setMessage(`Has elegido ${next} minutos. Confirma cuando estés listo.`); }} label="Duración de la sesión" name="duration" />
    <p className="wheel-demo__selection">Tu próxima sesión: <strong>{value} min</strong></p>
    <div className="mk-showcase__tabs wheel-demo__presets" aria-label="Duraciones rápidas">{['15', '25', '50'].map(preset => <button type="button" key={preset} aria-pressed={value === preset} onClick={() => setValue(preset)}>{preset} min</button>)}</div>
    <button type="submit" className="mk-showcase__button">Confirmar duración <span aria-hidden="true">↗</span></button>
    <p className="mk-showcase__hint" role="status">{message}</p>
  </form>;
}
