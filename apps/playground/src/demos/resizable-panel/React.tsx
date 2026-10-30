import { useRef, useState } from 'react';
import { ResizablePanel, type ResizablePanelHandle } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const CODE = `import { createDataTable } from '@yewdiel21/motion-kit';

const table = createDataTable(root, {
  columns,
  rows,
  pageSize: 10,
  selectable: true,
});`;

const LOG = ['$ pnpm dev', '  VITE v6.3.5  ready in 412 ms', '  ➜  Local:   http://localhost:5173/', '  ➜  press h + enter to show help', '12:04:17 [hmr] update /src/main.tsx'];

export default function Demo() {
  const panels = useRef<ResizablePanelHandle>(null);
  const [terminal, setTerminal] = useState(true);
  const [sizes, setSizes] = useState([68, 32]);
  return (
    <div className="ui-demo">
      <div className="ui-row">
        <button type="button" className="ui-pill" aria-pressed={terminal} onClick={() => panels.current?.toggle(1)}>
          Terminal
        </button>
        <button type="button" className="ui-pill" onClick={() => panels.current?.reset()}>
          Restablecer
        </button>
        <span className="ui-meta">
          Editor {Math.round(sizes[0]!)} % · Terminal {Math.round(sizes[1]!)} %
        </span>
      </div>
      <ResizablePanel
        ref={panels}
        orientation="vertical"
        sizes={[68, 32]}
        collapsible={[1]}
        labels={['Editor', 'Terminal']}
        handleButtons
        onResizeEnd={setSizes}
        onCollapse={(_index, shut) => setTerminal(!shut)}
        style={{ height: '22rem', border: '1px solid var(--mk-outline-soft)', borderRadius: 20, background: 'var(--mk-surface-1)' }}
      >
        <div data-min="30">
          <pre style={{ margin: 0, padding: '1rem', fontSize: '0.8125rem' }}>{CODE}</pre>
        </div>
        <div data-min="18" style={{ background: 'var(--mk-surface-2)' }}>
          <pre style={{ margin: 0, padding: '0.75rem 1rem', color: 'var(--mk-muted)', fontSize: '0.75rem' }}>{LOG.join('\n')}</pre>
        </div>
      </ResizablePanel>
    </div>
  );
}
