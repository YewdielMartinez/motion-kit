import { useState } from 'react';
import { FileExplorer, type FileEntry } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const KB = 1024;
const MB = 1024 * KB;

const START: FileEntry[] = [
  { id: 'src', name: 'src', children: [
    { id: 'components', name: 'components', children: [
      { id: 'button', name: 'Button.tsx', size: 4 * KB, modified: '2026-10-28' },
      { id: 'card', name: 'Card.tsx', size: 3 * KB, modified: '2026-10-22' },
    ] },
    { id: 'main', name: 'main.tsx', size: 1 * KB, modified: '2026-10-12' },
  ] },
  { id: 'public', name: 'public', children: [{ id: 'hero', name: 'hero.webp', size: 640 * KB, modified: '2026-09-02' }] },
  { id: 'docs', name: 'docs', children: [] },
  { id: 'readme', name: 'README.md', size: 6 * KB, modified: '2026-10-29' },
  { id: 'license', name: 'LICENSE', size: 1 * KB, modified: '2026-01-04' },
];

const count = (entries: FileEntry[]): number => entries.reduce((sum, entry) => sum + (entry.children ? count(entry.children) : 1), 0);

export default function Demo() {
  const [files, setFiles] = useState(START);
  const [view, setView] = useState<'list' | 'grid'>('grid');
  const [readOnly, setReadOnly] = useState(false);
  const [opened, setOpened] = useState<string | null>(null);
  return (
    <div className="ui-demo">
      <div className="ui-row">
        <button type="button" className="ui-pill" aria-pressed={view === 'grid'} onClick={() => setView((now) => (now === 'grid' ? 'list' : 'grid'))}>
          Cuadrícula
        </button>
        <button type="button" className="ui-pill" aria-pressed={readOnly} onClick={() => setReadOnly((on) => !on)}>
          Solo lectura
        </button>
        <button type="button" className="ui-pill" onClick={() => setFiles(START)}>
          Restaurar
        </button>
      </div>
      <FileExplorer
        files={files}
        onChange={setFiles}
        view={view}
        onViewChange={setView}
        readOnly={readOnly}
        rootLabel="mi-proyecto"
        label="Archivos del proyecto"
        onOpen={(file) => setOpened(file.name)}
        style={{ ['--mk-fx-height' as string]: '24rem' }}
      />
      <p className="ui-out" aria-live="polite">
        {opened ? `Abriste ${opened}` : `${count(files)} archivos en el proyecto`}
      </p>
    </div>
  );
}
