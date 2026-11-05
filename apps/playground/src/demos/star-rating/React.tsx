import { useState, type CSSProperties } from 'react';
import { StarRating } from '@yewdiel21/motion-kit/react';
import { useCustomize } from '../../lib/use-customize';
import '../_shared/ui-demo.css';

const ASPECTS = ['Puntualidad', 'Trato', 'Claridad'];

export default function Demo() {
  const custom = useCustomize();
  const [scores, setScores] = useState<Record<string, number>>({ Puntualidad: 5 });
  const rated = Object.values(scores).filter(Boolean);
  const average = rated.length ? rated.reduce((a, b) => a + b, 0) / rated.length : 0;
  const max = typeof custom.max === 'number' ? custom.max : 5;
  return (
    <div className="ui-demo">
      <article className="ui-card" data-customize-target style={{ '--mk-star-size': '1.5rem' } as CSSProperties}>
        {ASPECTS.map((aspect) => (
          <div key={aspect} className="ui-row" style={{ justifyContent: 'space-between' }}>
            <span>{aspect}</span>
            <StarRating
              label={aspect}
              name={aspect}
              max={max}
              allowClear={custom.allowClear !== false}
              readonly={custom.readonly === true}
              disabled={custom.disabled === true}
              value={Math.min(max, scores[aspect] ?? 0)}
              onChange={(value) => setScores((all) => ({ ...all, [aspect]: value }))}
            />
          </div>
        ))}
      </article>
      <article className="ui-card ui-split">
        <span className="ui-figure">{average ? average.toFixed(1).replace('.', ',') : '—'}</span>
        <div style={{ display: 'grid', gap: '0.25rem' }}>
          <StarRating readonly value={average} label="Media" style={{ ['--mk-star-size' as string]: '1.25rem' }} />
          <p className="ui-meta">Media de {rated.length} {rated.length === 1 ? 'aspecto' : 'aspectos'}</p>
        </div>
      </article>
    </div>
  );
}
