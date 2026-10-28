import { useState } from 'react';
import { CodeBlock } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const SAMPLES = {
  react: {
    title: 'Profile.tsx',
    language: 'tsx',
    code: `import { Drawer } from '@yewdiel21/motion-kit/react';

export function Profile() {
  return (
    <Drawer.Root side="right">
      <Drawer.Trigger className="mk-button">Perfil</Drawer.Trigger>
      <Drawer.Content>…</Drawer.Content>
    </Drawer.Root>
  );
}
`,
  },
  vanilla: {
    title: 'main.ts',
    language: 'ts',
    code: `import { createChart } from '@yewdiel21/motion-kit';

const chart = createChart(document.querySelector('#ventas'), {
  type: 'bar',
  labels: ['Lun', 'Mar', 'Mié'],
  series: [{ name: 'Ventas', values: [12, 18, 9] }],
});
`,
  },
  css: {
    title: 'theme.css',
    language: 'css',
    code: `.mk-chart {
  --mk-chart-1: var(--mk-accent);
  --mk-chart-radius: 24px;
}
`,
  },
} as const;

export default function Demo() {
  const [tab, setTab] = useState<keyof typeof SAMPLES>('react');
  const [result, setResult] = useState('Elige un ejemplo y cópialo.');
  const sample = SAMPLES[tab];
  return (
    <div className="ui-demo">
      <div className="ui-row" role="group" aria-label="Ejemplo">
        {(Object.keys(SAMPLES) as Array<keyof typeof SAMPLES>).map((key) => (
          <button key={key} type="button" className="ui-pill" aria-pressed={tab === key} onClick={() => setTab(key)}>
            {SAMPLES[key].title}
          </button>
        ))}
      </div>
      <CodeBlock code={sample.code} title={sample.title} language={sample.language} lineNumbers highlightLines={tab === 'react' ? [5] : []} onCopy={(ok) => setResult(ok ? `${sample.title} copiado.` : 'No se pudo copiar: el código quedó seleccionado.')} />
      <p className="ui-out" aria-live="polite">
        {result}
      </p>
    </div>
  );
}
