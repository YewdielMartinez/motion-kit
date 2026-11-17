import { useState } from 'react';
import { MultiSelect } from '@yewdiel21/motion-kit/react';
import { useCustomize } from '../../lib/use-customize';
import '../_shared/ui-demo.css';

const COUNTRIES = [
  ['mx', 'México'], ['ar', 'Argentina'], ['co', 'Colombia'], ['cl', 'Chile'], ['pe', 'Perú'], ['es', 'España'], ['uy', 'Uruguay'],
  ['ec', 'Ecuador'], ['bo', 'Bolivia'], ['py', 'Paraguay'], ['ve', 'Venezuela'], ['cr', 'Costa Rica'], ['pa', 'Panamá'], ['gt', 'Guatemala'],
].map(([value, label]) => ({ value: value!, label: label!, group: ['es'].includes(value!) ? 'Europa' : 'América' }));

export default function Demo() {
  const c = useCustomize();
  const [countries, setCountries] = useState(['mx', 'co']);
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div>
          <h3>Países del envío</h3>
          <p className="ui-meta">{countries.length ? `${countries.length} ${countries.length === 1 ? 'país' : 'países'} con envío gratis` : 'Sin países: el envío se cobra en todos'}</p>
        </div>
        <MultiSelect
          data-customize-target=""
          size={(c.size as 'sm' | 'md' | 'lg' | undefined) ?? 'md'}
          variant={(c.variant as 'filled' | 'outlined' | undefined) ?? 'filled'}
          max={c.max as number | undefined}
          closeOnSelect={c.closeOnSelect === true}
          disabled={c.disabled === true}
          options={COUNTRIES}
          value={countries}
          onChange={setCountries}
          label="Países"
          placeholder="Buscar país…"
        />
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
