import { useState } from 'react';
import { ThemePicker } from '@yewdiel21/motion-kit/react';
import '@yewdiel21/motion-kit/css/themes';

export default function Demo() {
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <div className="demo-stack">
      <ThemePicker themes={['neogreen', 'pink', 'super-blue', 'brown', 'oled']} onChange={setChosen} />
      <p className="out">{chosen ? `Elegido: ${chosen}` : 'Elige un color'}</p>
    </div>
  );
}
