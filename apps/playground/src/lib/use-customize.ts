import { useEffect, useState } from 'react';
import type { CustomizeValues } from './customize';

declare global {
  interface Window {
    __mkCustomize?: CustomizeValues;
  }
}

/**
 * Live values from the page's "Personalizar" panel, for React demos.
 * Returns {} until the panel publishes (and on pages without a panel), so
 * demos keep their own defaults: `const c = useCustomize(); <X rowHeight={c.rowHeight as number ?? 36} />`.
 */
export function useCustomize(): CustomizeValues {
  const [values, setValues] = useState<CustomizeValues>(() => (typeof window === 'undefined' ? {} : (window.__mkCustomize ?? {})));
  useEffect(() => {
    const onChange = (event: Event) => setValues({ ...(event as CustomEvent<{ values: CustomizeValues }>).detail.values });
    window.addEventListener('mk:customize', onChange);
    if (window.__mkCustomize) setValues({ ...window.__mkCustomize });
    return () => window.removeEventListener('mk:customize', onChange);
  }, []);
  return values;
}
