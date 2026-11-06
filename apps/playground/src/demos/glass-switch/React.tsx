import { useEffect, useState, type CSSProperties } from 'react';
import { GlassSwitch } from '@yewdiel21/motion-kit/react';
import { useCustomize } from '../../lib/use-customize';
import { ROWS } from './rows';
import './demo.css';

type Name = (typeof ROWS)[number]['name'];

const pageDark = () => document.documentElement.dataset.mkMode !== 'light';

export default function Demo() {
  const c = useCustomize();
  const [values, setValues] = useState<Record<Name, boolean>>({ wifi: true, bluetooth: false, dark: true, airplane: false });
  // The page's mode exists only in the browser: render dark like the server, then match it.
  useEffect(() => setValues((all) => ({ ...all, dark: pageDark() })), []);

  const size = (c.size as 'sm' | 'md' | 'lg' | undefined) ?? 'md';
  const solid = (c.solid as boolean | undefined) ?? false;
  const duration = (c.duration as number | undefined) ?? 0.5;
  const colours = {
    ...(typeof c.accent === 'string' ? { '--mk-glass-switch-accent': c.accent } : null),
    ...(typeof c.thumbColor === 'string' ? { '--mk-glass-switch-thumb-off': c.thumbColor } : null),
  } as CSSProperties;
  const on = ROWS.filter((row) => values[row.name] && !('disabled' in row && row.disabled)).map((row) => row.name);

  return (
    // "Modo oscuro" turns this card day or night; the page keeps its own mode.
    <form className="gsd" data-gsd-scheme={values.dark ? 'dark' : 'light'} onSubmit={(event) => event.preventDefault()}>
      <header className="gsd__head">
        <h3>Ajustes rápidos</h3>
        <p>Pulsa, arrastra o usa Espacio</p>
      </header>
      <ul className="gsd__list">
        {ROWS.map((row, i) => {
          const main = i === 0;
          const theme = 'theme' in row && row.theme;
          return (
            <li key={row.name}>
              <GlassSwitch
                className="gsd__row"
                name={row.name}
                label={row.label}
                checked={values[row.name]}
                onChange={(checked) => setValues((all) => ({ ...all, [row.name]: checked }))}
                disabled={main ? ((c.disabled as boolean | undefined) ?? false) : 'disabled' in row ? row.disabled : undefined}
                icons={main && c.icons ? (c.icons as 'none' | 'theme') : theme ? 'theme' : 'none'}
                size={size}
                solid={solid}
                duration={duration}
                style={theme ? undefined : colours}
                data-customize-target={main ? '' : undefined}
              >
                <span className="gsd__icon">
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill={row.name === 'dark' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <path d={row.path} />
                  </svg>
                </span>
                <span className="gsd__text">
                  <strong>{row.label}</strong>
                  <span>{values[row.name] ? row.on : row.off}</span>
                </span>
              </GlassSwitch>
            </li>
          );
        })}
      </ul>
      <p className="gsd__out ui-hint" aria-live="polite">
        FormData: <code>{on.length ? on.join(', ') : '—'}</code>
      </p>
    </form>
  );
}
