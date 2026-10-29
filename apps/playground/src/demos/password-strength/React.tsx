import { useState } from 'react';
import { PasswordStrength } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

export default function Demo() {
  const [score, setScore] = useState(0);
  const [label, setLabel] = useState('');
  const [saved, setSaved] = useState(false);
  return (
    <form
      className="ui-card ui-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(true);
      }}
    >
      <div>
        <h3>Cambiar contraseña</h3>
        <p className="ui-meta">Mínimo 10 caracteres.</p>
      </div>
      <PasswordStrength
        name="new-password"
        aria-label="Contraseña nueva"
        minLength={10}
        onStrength={(result) => {
          setScore(result.score);
          setLabel(result.label);
          setSaved(false);
        }}
      />
      <button type="submit" className="mk-button" disabled={score < 3}>
        {saved ? 'Guardada ✓' : 'Guardar'}
      </button>
      <p className="ui-out" aria-live="polite">
        {label ? `Nivel ${score} de 4 · ${label}` : 'Escribe para ver la fortaleza'}
      </p>
    </form>
  );
}
