import { useState } from 'react';
import { TemperatureSlider } from '@yewdiel21/motion-kit/react';
import { press } from '@yewdiel21/motion-kit';
import './demo.css';
export default function Demo() {
  const [value, setValue] = useState(22); const [fahrenheit, setFahrenheit] = useState(false);
  const celsius = fahrenheit ? (value - 32) * 5 / 9 : value;
  const toValue = (n: number) => fahrenheit ? Math.round(n * 9 / 5 + 32) : n;
  return <section className="temperature-demo">
    <header><div><small>UN ESPACIO A TU GUSTO</small><h3>Estudio Norte.</h3></div><button type="button" aria-label={fahrenheit ? 'Cambiar a grados Celsius' : 'Cambiar a grados Fahrenheit'} onClick={(event) => { press(event.currentTarget); setValue(fahrenheit ? Math.round(celsius) : Math.round(celsius * 9 / 5 + 32)); setFahrenheit(!fahrenheit); }}>°C ⇄ °F</button></header>
    <TemperatureSlider label="Temperatura deseada" value={value} onInput={setValue} unit={fahrenheit ? 'F' : 'C'} min={fahrenheit ? 60 : 16} max={fahrenheit ? 86 : 30} name="temperature" />
    <div className="presets" aria-label="Temperaturas guardadas">{[[18, 'Eco'], [22, 'Confort'], [26, 'Cálido']].map(([level, label]) => { const target = toValue(Number(level)); return <button type="button" key={level} aria-pressed={value === target} onClick={(event) => { press(event.currentTarget); setValue(target); }}>{label} · {target}°</button>; })}</div>
    <footer><span>Sensación deseada</span><strong aria-live="polite">{celsius < 20 ? 'Fresco y ligero' : celsius > 24 ? 'Un poco más cálido' : 'En su punto'}</strong></footer>
  </section>;
}
