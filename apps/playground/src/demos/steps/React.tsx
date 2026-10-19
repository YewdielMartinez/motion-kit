import { useState } from 'react';
import { ChatBackground, Steps } from '@yewdiel21/motion-kit/react';

export default function Demo() {
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const save = () => {
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setStep(2);
    }, 1500);
  };
  return (
    <div className="demo-stack">
      <div className="steps-box">
        <Steps className="mk-steps" index={step} onChange={setStep} busy={busy}>
          <ChatBackground />
          <p className="steps-count">
            Paso <Steps.Counter /> de 3
          </p>
          <Steps.Step>
            <h2 data-mk-flow-item>Bienvenida</h2>
            <p data-mk-flow-item>Controlado desde React con index.</p>
            <button type="button" className="mk-button mk-button--primary" data-mk-flow-item onClick={() => setStep(1)}>
              Empezar
            </button>
          </Steps.Step>
          <Steps.Step>
            <h2 data-mk-flow-item>Tu objetivo</h2>
            <div className="row" data-mk-flow-item>
              <button type="button" className="mk-button mk-button--text" onClick={() => setStep(0)}>
                Atrás
              </button>
              <button type="button" className="mk-button mk-button--primary" onClick={save} disabled={busy}>
                {busy ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </Steps.Step>
          <Steps.Step>
            <h2 data-mk-flow-item>Hecho</h2>
            <button type="button" className="mk-button" data-mk-flow-item onClick={() => setStep(0)}>
              Otra vez
            </button>
          </Steps.Step>
        </Steps>
      </div>
    </div>
  );
}
