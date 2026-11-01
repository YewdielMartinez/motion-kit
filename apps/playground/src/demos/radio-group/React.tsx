import { useState } from 'react';
import { RadioGroup, Select, type RadioGroupProps } from '@yewdiel21/motion-kit/react';
const variants = [{ value: 'card', label: 'Tarjetas' }, { value: 'pill', label: 'Píldoras' }, { value: 'list', label: 'Lista' }];
import { press } from '@yewdiel21/motion-kit';
import './demo.css';
const plans = [{ value: 'personal', label: 'Personal', description: '$9 · Para tus proyectos' }, { value: 'studio', label: 'Estudio', description: '$19 · Un equipo pequeño' }, { value: 'team', label: 'Equipo', description: '$39 · Espacio para crecer' }];
const cycles = [{ value: 'monthly', label: 'Mensual' }, { value: 'annual', label: 'Anual · −20 %' }];
const prices: Record<string, number> = { personal: 9, studio: 19, team: 39 }; const names: Record<string, string> = { personal: 'Personal', studio: 'Estudio', team: 'Equipo' };
export default function Demo() {
  const [plan, setPlan] = useState<string | null>('studio'); const [cycle, setCycle] = useState<string | null>('monthly'); const [variant, setVariant] = useState<RadioGroupProps['variant']>('card'); const [saved, setSaved] = useState(false);
  const total = Math.round(prices[plan ?? 'studio']! * (cycle === 'annual' ? .8 : 1) * 100) / 100;
  return <section className="radio-demo">
    <header><div><h3>A tu ritmo.</h3><p>Elige el espacio que necesitas hoy.</p></div><Select label="Variante de radio group" options={variants} value={variant} onChange={(next) => setVariant(next as RadioGroupProps['variant'])} /></header>
    <RadioGroup items={plans} value={plan} name="plan" label="Plan" variant={variant} onChange={(value) => { setPlan(value); setSaved(false); }} />
    <RadioGroup items={cycles} value={cycle} name="cycle" label="Facturación" onChange={(value) => { setCycle(value); setSaved(false); }} />
    <footer><output>${total}<small> / mes</small></output><button type="button" onClick={(event) => { press(event.currentTarget); setSaved(true); }}>Elegir {names[plan ?? 'studio']} ↗</button></footer>
    <p aria-live="polite">{saved ? `${names[plan ?? 'studio']} seleccionado en esta demo.` : 'Puedes cambiar de plan cuando quieras.'}</p>
  </section>;
}
