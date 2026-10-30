import { useRef, useState } from 'react';
import { SplitView, type SplitViewHandle } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const PRESETS = [
  ['30 / 70', 0.3],
  ['50 / 50', 0.5],
  ['70 / 30', 0.7],
] as const;

export default function Demo() {
  const split = useRef<SplitViewHandle>(null);
  const [ratio, setRatio] = useState(0.5);
  const [closed, setClosed] = useState<'start' | 'end' | null>(null);
  return (
    <div className="ui-demo">
      <div className="ui-row">
        {PRESETS.map(([label, value]) => (
          <button key={label} type="button" className="ui-pill" aria-pressed={!closed && Math.abs(ratio - value) < 0.02} onClick={() => setRatio(value)}>
            {label}
          </button>
        ))}
        <button type="button" className="ui-pill" aria-pressed={closed === 'end'} onClick={() => split.current?.toggle('end')}>
          Solo código
        </button>
      </div>
      <SplitView
        ref={split}
        ratio={ratio}
        onChange={setRatio}
        onCollapse={setClosed}
        labels={['Código', 'Vista previa']}
        stackBelow={520}
        style={{ height: '20rem' }}
      >
        {[
          <pre key="code" style={{ margin: 0, padding: '1rem', fontSize: '0.8125rem' }}>
            {'<button class="mk-button mk-button--primary">\n  Guardar\n</button>'}
          </pre>,
          <div key="preview" style={{ display: 'grid', placeItems: 'center', height: '100%', background: 'var(--mk-surface-2)' }}>
            <button type="button" className="mk-button mk-button--primary">
              Guardar
            </button>
          </div>,
        ]}
      </SplitView>
      <p className="ui-out" aria-live="polite">
        {closed ? `Área cerrada: ${closed === 'start' ? 'código' : 'vista previa'}` : `Proporción: ${Math.round(ratio * 100)} / ${Math.round((1 - ratio) * 100)}`}
      </p>
    </div>
  );
}
