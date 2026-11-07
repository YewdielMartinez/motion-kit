import { useState } from 'react';
import { Select, Stepper, type StepperProps } from '@yewdiel21/motion-kit/react';
import './demo.css';
const items = [{ label: 'Espacio', description: 'Ponle nombre' }, { label: 'Equipo', description: 'A tu medida' }, { label: 'Listo', description: 'Revisa y comienza' }];
const variants = [{ value: 'horizontal', label: 'Horizontal' }, { value: 'vertical', label: 'Vertical' }, { value: 'compact', label: 'Compacto' }, { value: 'dots', label: 'Puntos' }];
const teams = ['Solo yo', '2–5 personas', '6–20 personas'].map((text) => ({ value: text, label: text }));
const titles = ['Empieza por un nombre.', '¿Cómo trabajas?', 'Todo tiene su lugar.'];
const copies = ['Un lugar para tus ideas y los pequeños avances.', 'Elige el tamaño de tu equipo. Puedes cambiarlo después.', 'Tu espacio está listo en esta vista previa.'];
export default function Demo() {
  const [value, setValue] = useState(0); const [variant, setVariant] = useState<StepperProps['variant']>('horizontal');
  const [name, setName] = useState('Estudio Norte'); const [team, setTeam] = useState('Solo yo'); const [indicator, setIndicator] = useState(false);
  return <section className="stepper-demo">
    <header><small>CREA TU ESPACIO</small><div className="stepper-demo__tools"><label className="stepper-demo__toggle"><input type="checkbox" role="switch" className="mk-switch" checked={indicator} onChange={(event) => setIndicator(event.target.checked)} />Solo indicador</label><Select label="Variante del stepper" options={variants} value={variant} onChange={(next) => setVariant(next as StepperProps['variant'])} /></div></header>
    <Stepper items={items} value={value} onChange={setValue} variant={variant} readOnly={indicator} label="Crear espacio" />
    <main><h3>{titles[value]}</h3><p>{copies[value]}</p>
      {value === 0 && <label>Nombre del espacio<input value={name} placeholder="Mi estudio" onChange={(event) => setName(event.target.value)} /></label>}
      {value === 1 && <div className="stepper-demo__field"><span>Tamaño del equipo</span><Select label="Tamaño del equipo" options={teams} value={team} onChange={setTeam} /></div>}
      {value === 2 && <p>{name || 'Mi estudio'} · {team}</p>}
    </main>
    <footer><button type="button" data-action="back" disabled={value === 0} onClick={() => setValue(value - 1)}>Atrás</button><button type="button" data-action="next" onClick={() => setValue(value === 2 ? 0 : value + 1)}>{value === 2 ? 'Empezar de nuevo ↺' : 'Continuar →'}</button></footer>
  </section>;
}
