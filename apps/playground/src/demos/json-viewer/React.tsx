import { useState } from 'react';
import { JsonViewer } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const THEME = {
  name: 'Melon Mind',
  version: 3,
  dark: false,
  colors: { accent: '#7c5cff', surface: '#fbf8ff', text: '#1d1a24', error: 'rgb(186 26 26)' },
  radii: { field: 12, panel: 20, chip: 8 },
  fonts: ['Inter', 'JetBrains Mono'],
  deprecated: null,
};

export default function Demo() {
  const [theme, setTheme] = useState<typeof THEME>(THEME);
  const [picked, setPicked] = useState('Selecciona una fila para ver su ruta.');
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div>
          <h3>Tema exportado</h3>
          <p className="ui-meta">Cambia el tema: la vista conserva lo abierto y marca lo que cambió.</p>
        </div>
        <div className="ui-row">
          <button
            type="button"
            className="ui-pill"
            aria-pressed={theme.dark}
            onClick={() =>
              setTheme((now) => ({
                ...now,
                version: now.version + 1,
                dark: !now.dark,
                colors: now.dark ? THEME.colors : { ...now.colors, surface: '#1d1a24', text: '#f3eefc' },
              }))
            }
          >
            Modo oscuro
          </button>
          <button type="button" className="ui-pill" onClick={() => setTheme((now) => ({ ...now, version: now.version + 1, radii: { ...now.radii, pill: 999 } as typeof now.radii }))}>
            Añadir radio «pill»
          </button>
        </div>
        <JsonViewer data={theme} expandDepth={2} rootName="tema" sortKeys onSelect={(path, value) => setPicked(`${path} = ${JSON.stringify(value)}`)} />
        <p className="ui-out" aria-live="polite">
          {picked}
        </p>
      </article>
    </div>
  );
}
