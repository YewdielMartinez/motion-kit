import { useState } from 'react';
import { ImagePreview } from '@yewdiel21/motion-kit/react';
import { SCENES } from '../_shared/scenes';
import '../_shared/ui-demo.css';

export default function Demo() {
  const [state, setState] = useState('Galería cerrada');
  return (
    <div className="ui-demo">
      <ImagePreview
        images={SCENES.map((scene) => ({ src: scene.src, alt: scene.alt, caption: scene.caption }))}
        onOpenChange={(open) => setState(open ? 'Galería abierta' : 'Galería cerrada')}
        onChange={(index) => setState(`Viendo ${SCENES[index]!.caption}`)}
        style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}
      />
      <p className="ui-out" aria-live="polite">
        {state}
      </p>
    </div>
  );
}
