import { useRef, useState } from 'react';
import { EqualizerSlider } from '@yewdiel21/motion-kit/react';
import { press } from '@yewdiel21/motion-kit';
import './demo.css';
export default function Demo() {
  const [value, setValue] = useState(60); const previous = useRef(60);
  return <section className="equalizer-demo">
    <header><span className="speaker"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z M17 8a6 6 0 0 1 0 8 M20 5a10 10 0 0 1 0 14" /></svg></span><div><small>ENCUENTRA TU NIVEL</small><h3>Todo en equilibrio.</h3></div></header>
    <EqualizerSlider label="Volumen principal" name="volume" value={value} onInput={setValue} bars={44} />
    <div className="presets" aria-label="Ajustes de volumen">{[[30, 'Suave'], [60, 'Equilibrado'], [85, 'Intenso']].map(([level, label]) => <button type="button" key={level} aria-pressed={value === level} onClick={(event) => { press(event.currentTarget); setValue(Number(level)); }}>{label} · {level}</button>)}</div>
    <footer><p>Vista previa de nivel · sin reproducción</p><button type="button" aria-pressed={value === 0} onClick={(event) => { press(event.currentTarget); if (value) { previous.current = value; setValue(0); } else setValue(previous.current); }}>{value === 0 ? 'Restaurar nivel' : 'Poner a cero'}</button></footer>
  </section>;
}
