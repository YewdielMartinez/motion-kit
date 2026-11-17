import { Component, lazy, Suspense, useEffect, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react';
import Legacy, { StretchFooterPage } from '../demos/ReactDemo';

// The toaster loads only for the toast preview: a static import put the toast engine in every preview.
const Toaster = lazy(() => import('@yewdiel21/motion-kit/react').then(module => ({ default: module.Toaster })));

const modules = import.meta.glob<{ default: ComponentType }>('../demos/*/React.tsx');
const demos: Record<string, LazyExoticComponent<ComponentType>> = Object.fromEntries(
  Object.entries(modules).map(([path, load]) => [path, lazy(load)]),
);

class PreviewBoundary extends Component<{ name: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed
      ? <p className="preview-message">No se pudo cargar la demo. <a href={`/${this.props.name}/`} target="_blank" rel="noopener noreferrer">Abrir componente</a></p>
      : this.props.children;
  }
}

export default function PreviewDemo({ name }: { name: string }) {
  const Demo = demos[`../demos/${name}/React.tsx`];
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('dialog[open]')) {
        window.parent.postMessage({ type: 'mk-preview:escape' }, location.origin);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return <PreviewBoundary name={name}><Suspense fallback={<p className="preview-message">Cargando…</p>}>
    {name === 'toast' && <Toaster />}
    {Demo ? <Demo /> : name === 'stretch-footer' ? <StretchFooterPage /> : <Legacy name={name} />}
  </Suspense></PreviewBoundary>;
}
