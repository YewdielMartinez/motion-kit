import { useState } from 'react';
import { Menu } from '@yewdiel21/motion-kit/react';
import { useCustomize } from '../../lib/use-customize';

export default function Demo() {
  const [chosen, setChosen] = useState<string | null>(null);
  const c = useCustomize();
  return (
    <div className="demo-stack">
      <Menu.Root onSelect={(value) => setChosen(value)} placement={c.placement as never}>
        <Menu.Trigger className="mk-button mk-button--tonal">
          <span className="mk-icon">sort</span>Ordenar
        </Menu.Trigger>
        <Menu.Content aria-label="Ordenar" data-customize-target="" density={c.density as 'comfortable' | 'compact' | undefined}>
          <Menu.Item value="fecha">
            <span className="mk-icon">event</span>Por fecha
          </Menu.Item>
          <Menu.Item value="nombre">
            <span className="mk-icon">sort_by_alpha</span>Por nombre
          </Menu.Item>
          <Menu.Item value="prioridad">
            <span className="mk-icon">flag</span>Por prioridad
          </Menu.Item>
        </Menu.Content>
      </Menu.Root>
      <p className="out">{chosen ? `Orden: ${chosen}` : 'Sin ordenar'}</p>
    </div>
  );
}
