import { useState } from 'react';
import { RatingScale } from '@yewdiel21/motion-kit/react';
import { press } from '@yewdiel21/motion-kit';
import './demo.css';
export default function Demo() {
  const [recommend, setRecommend] = useState<number | null>(null); const [feeling, setFeeling] = useState<number | null>(null); const [saved, setSaved] = useState(false);
  return <section className="rating-demo">
    <header><small>TE ESCUCHAMOS</small><h3>¿Lo recomendarías?</h3></header>
    <div><RatingScale name="recommend" label="Probabilidad de recomendar, de 0 a 10" value={recommend} onChange={(value) => { setRecommend(value); setSaved(false); }} /><div className="ends"><span>Nada probable</span><span>Muy probable</span></div></div>
    <div><h4>¿Y cómo te sentiste hoy?</h4><RatingScale variant="sentiment" name="feeling" label="Tu experiencia de hoy" value={feeling} onChange={(value) => { setFeeling(value); setSaved(false); }} /></div>
    <footer><p aria-live="polite">{saved ? `Gracias. Opinión guardada: ${recommend}/10.` : 'Dos respuestas. Una mejor experiencia.'}</p><button type="button" disabled={recommend === null || feeling === null} onClick={(event) => { press(event.currentTarget); setSaved(true); }}>{saved ? 'Guardado ✓' : 'Guardar opinión ↗'}</button></footer>
  </section>;
}
