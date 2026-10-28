import { useState } from 'react';
import { Questionnaire, type Question } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const QUESTIONS: Question[] = [
  { id: 'equipo', label: '¿Cuántas personas hay en tu equipo?', type: 'single', required: true, options: ['Solo yo', '2–5', '6–20', 'Más de 20'] },
  { id: 'herramientas', label: '¿Qué usáis hoy?', type: 'multiple', required: true, description: 'Marca al menos una.', options: ['Hojas de cálculo', 'Calendario', 'Un CRM', 'Papel'] },
  { id: 'comentario', label: '¿Algo más que debamos saber?', type: 'textarea', placeholder: 'Opcional' },
];

const LABELS: Record<string, string> = { equipo: 'Equipo', herramientas: 'Herramientas', comentario: 'Comentario' };

export default function Demo() {
  const [step, setStep] = useState(0);
  const [sent, setSent] = useState(0);
  return (
    <div className="ui-demo">
      <Questionnaire
        questions={QUESTIONS}
        defaultAnswers={{ equipo: '2–5' }}
        onChange={(index) => setStep(index)}
        onComplete={() => setSent((n) => n + 1)}
        labels={{ finish: 'Enviar', step: (index, count) => `Paso ${index + 1} de ${count}` }}
        complete={(answers) => (
          <div style={{ display: 'grid', gap: '0.75rem', width: '100%' }}>
            <h3 style={{ margin: 0, fontWeight: 500 }}>¡Gracias! Esto es lo que enviaste</h3>
            <ul className="ui-summary">
              {Object.entries(answers).map(([key, value]) => (
                <li key={key}>
                  <span>{LABELS[key] ?? key}</span>
                  <strong>{(Array.isArray(value) ? value.join(', ') : value) || '—'}</strong>
                </li>
              ))}
            </ul>
          </div>
        )}
      />
      <p className="ui-out" aria-live="polite">
        {sent ? `Enviado ${sent} ${sent === 1 ? 'vez' : 'veces'} · la app decide dónde guardar` : `Paso ${step + 1} de ${QUESTIONS.length}`}
      </p>
    </div>
  );
}
