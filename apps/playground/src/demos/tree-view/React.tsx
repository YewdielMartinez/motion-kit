import { useRef, useState } from 'react';
import { TreeView, type TreeNode, type TreeViewHandle } from '@yewdiel21/motion-kit/react';
import '../_shared/ui-demo.css';

const FILES: TreeNode[] = [
  { id: 'src', label: 'src', icon: '📁', children: [
    { id: 'components', label: 'components', icon: '📁', children: [
      { id: 'button', label: 'Button.tsx', icon: '📄' },
      { id: 'card', label: 'Card.tsx', icon: '📄' },
      { id: 'modal', label: 'Modal.tsx', icon: '📄' },
    ] },
    { id: 'hooks', label: 'hooks', icon: '📁', children: [{ id: 'use-theme', label: 'useTheme.ts', icon: '📄' }] },
    { id: 'main', label: 'main.tsx', icon: '📄' },
  ] },
  { id: 'public', label: 'public', icon: '📁', children: [{ id: 'logo', label: 'logo.svg', icon: '🖼️' }, { id: 'favicon', label: 'favicon.ico', icon: '🖼️' }] },
  // Comes from the server the first time it opens.
  { id: 'node_modules', label: 'node_modules', icon: '📦', hasChildren: true },
  { id: 'package', label: 'package.json', icon: '🧾' },
  { id: 'readme', label: 'README.md', icon: '📝' },
];

const loadModules = (): Promise<TreeNode[]> =>
  new Promise((resolve) =>
    setTimeout(() => resolve(['gsap', 'react', 'react-dom', 'vite'].map((name) => ({ id: `nm-${name}`, label: name, icon: '📦' }))), 900),
  );

export default function Demo() {
  const tree = useRef<TreeViewHandle>(null);
  const [selected, setSelected] = useState<string | null>('main');
  const [label, setLabel] = useState('main.tsx');
  return (
    <div className="ui-demo">
      <article className="ui-card">
        <div>
          <h3>Explorador del repositorio</h3>
          <p className="ui-meta">Con el teclado: ↑ ↓ para moverte, → abre, ← cierra, * abre las hermanas y escribir salta a un nombre.</p>
        </div>
        <div className="ui-row">
          <button type="button" className="ui-pill" onClick={() => tree.current?.expandAll()}>
            Abrir todo
          </button>
          <button type="button" className="ui-pill" onClick={() => tree.current?.collapseAll()}>
            Cerrar todo
          </button>
          <button
            type="button"
            className="ui-pill"
            onClick={() => {
              tree.current?.reveal('modal');
              setSelected('modal');
              setLabel('Modal.tsx');
            }}
          >
            Ir a Modal.tsx
          </button>
        </div>
        <TreeView
          ref={tree}
          nodes={FILES}
          expanded={['src']}
          selected={selected}
          label="Archivos del repositorio"
          loadChildren={loadModules}
          onSelect={(node) => {
            setSelected(node.id);
            setLabel(node.label);
          }}
        />
        <p className="ui-out" aria-live="polite">
          Abierto: {label}
        </p>
      </article>
    </div>
  );
}
