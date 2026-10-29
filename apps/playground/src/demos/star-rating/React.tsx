import { useState } from 'react';
import { StarRating } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const ASPECTS = ['Puntualidad', 'Trato', 'Claridad'];

export default function Demo() {
  const [scores, setScores] = useState<Record<string, number>>({ Puntualidad: 5 });
  const rated = Object.values(scores).filter(Boolean);
  const average = rated.length ? rated.reduce((a, b) => a + b, 0) / rated.length : 0;
  return (
    <div className="ui-demo">
      <article className="ui-card">
        {ASPECTS.map((aspect) => (
          <div key={aspect} className="ui-row" style={{ justifyContent: 'space-between' }}>
            <span>{aspect}</span>
            <StarRating label={aspect} name={aspect} value={scores[aspect] ?? 0} onChange={(value) => setScores((all) => ({ ...all, [aspect]: value }))} style={{ ['--mk-star-size' as string]: '1.5rem' }} />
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
