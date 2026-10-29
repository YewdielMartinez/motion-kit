import { useState } from 'react';
import { MultiSelect } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const COUNTRIES = [
  ['mx', 'México'], ['ar', 'Argentina'], ['co', 'Colombia'], ['cl', 'Chile'], ['pe', 'Perú'], ['es', 'España'], ['uy', 'Uruguay'],
  ['ec', 'Ecuador'], ['bo', 'Bolivia'], ['py', 'Paraguay'], ['ve', 'Venezuela'], ['cr', 'Costa Rica'], ['pa', 'Panamá'], ['gt', 'Guatemala'],
].map(([value, label]) => ({ value: value!, label: label!, group: ['es'].includes(value!) ? 'Europa' : 'América' }));

export default function Demo() {
  const [countries, setCountries] = useState(['mx', 'co']);
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div>
          <h3>Países del envío</h3>
          <p className="ui-meta">{countries.length ? `${countries.length} ${countries.length === 1 ? 'país' : 'países'} con envío gratis` : 'Sin países: el envío se cobra en todos'}</p>
        </div>
        <MultiSelect options={COUNTRIES} value={countries} onChange={setCountries} label="Países" placeholder="Buscar país…" />
        <div className="ui-row">
          <button type="button" className="ui-pill" onClick={() => setCountries(COUNTRIES.filter((c) => c.group === 'América').slice(0, 5).map((c) => c.value))}>
            Los 5 primeros de América
          </button>
          <button type="button" className="ui-pill" disabled={!countries.length} onClick={() => setCountries([])}>
            Limpiar
          </button>
        </div>
      </article>
    </div>
  );
}
