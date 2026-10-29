import { useState } from 'react';
import { Popover } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

export default function Demo() {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('Disponible');
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div className="ui-row" style={{ justifyContent: 'space-between' }}>
          <div>
            <h3>Lucía Fernández</h3>
            <p className="ui-meta">{status}</p>
          </div>
          <Popover
            open={open}
            onOpenChange={setOpen}
            label="Tu estado"
            trigger={
              <button type="button" className="ui-pill" aria-label="Cambiar estado">
                LF
              </button>
            }
          >
            <strong>Tu estado</strong>
            <div style={{ display: 'grid', gap: '0.4rem' }}>
              {['Disponible', 'En una reunión', 'No molestar'].map((option) => (
                <button key={option} type="button" className="ui-pill" aria-pressed={status === option} data-mk-close="" onClick={() => setStatus(option)}>
                  {option}
                </button>
              ))}
            </div>
          </Popover>
        </div>
      </article>
    </div>
  );
}
