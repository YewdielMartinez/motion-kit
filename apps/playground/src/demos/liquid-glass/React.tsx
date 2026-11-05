import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { LiquidGlass, Toolbar } from '@yewdiel21/motion-kit/react';
import { gsap, EASE, rollDigits, type LiquidGlassInstance, type LiquidGlassOptions } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import { SURFACE_TOOLS, SEARCH_PATH, MINUS_PATH, PLUS_PATH, CENTER_PATH, LENS_SIZES, type SurfaceValue } from './paths';
import './demo.css';

const Icon = ({ d, size = 18 }: { d: string; size?: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

export default function Demo() {
  const c = useCustomize();
  const [text, setText] = useState('');
  const [surface, setSurface] = useState<SurfaceValue>('squircle');
  const [size, setSize] = useState(1);
  const lens = useRef<HTMLElement>(null);
  const lensGlass = useRef<LiquidGlassInstance | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const outX = useRef<HTMLOutputElement>(null);
  const outY = useRef<HTMLOutputElement>(null);
  const shown = useRef({ x: 0, y: 0 });

  // The panel's surface moves the toolbar too.
  useEffect(() => {
    if (typeof c.surface === 'string') setSurface(c.surface as SurfaceValue);
  }, [c.surface]);

  // The panel's values; the lens takes the toolbar's surface unless the panel picks one.
  const look: LiquidGlassOptions = {
    thickness: c.thickness as number | undefined,
    bezel: c.bezel as number | undefined,
    ior: c.ior as number | undefined,
    blur: c.blur as number | undefined,
    specularOpacity: c.specularOpacity as number | undefined,
    specularSaturation: c.specularSaturation as number | undefined,
    scale: c.scale as number | undefined,
    lightAngle: c.lightAngle as number | undefined,
    fallback: c.fallback as LiquidGlassOptions['fallback'],
  };
  const lensLook: LiquidGlassOptions = {
    ...look,
    surface,
    tint: (c.tint as string) || undefined,
    tintOpacity: c.tintOpacity as number | undefined,
    radius: c.radius ? (c.radius as number) : undefined,
  };

  const readout = ({ x, y }: { x: number; y: number }) => {
    rollDigits(outX.current, String(x).replace('-', '−'), x >= shown.current.x ? 1 : -1, 0.3);
    rollDigits(outY.current, String(y).replace('-', '−'), y >= shown.current.y ? 1 : -1, 0.3);
    shown.current = { x, y };
  };
  const center = () => {
    lensGlass.current?.moveTo(0, 0);
    readout({ x: 0, y: 0 });
  };
  const resize = (step: number) => {
    const next = Math.max(0, Math.min(LENS_SIZES.length - 1, size + step));
    if (next === size) return;
    const ratio = LENS_SIZES[size]! / LENS_SIZES[next]!;
    setSize(next);
    if (lens.current && !matchMedia('(prefers-reduced-motion: reduce)').matches) gsap.fromTo(lens.current, { scale: ratio }, { scale: 1, duration: 0.5, ease: EASE.swatch, clearProps: 'scale' });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    event.stopPropagation();
    search.current?.focus();
  };

  return (
    <div className="lgd" onKeyDown={onKeyDown}>
      <div className="lgd__art" aria-hidden="true">
        <span className="lgd__shape lgd__shape--sun" />
        <span className="lgd__shape lgd__shape--band" />
        <span className="lgd__shape lgd__shape--dot" />
        <span className="lgd__shape lgd__shape--ring" />
        <p className="lgd__type">
          <span>{text.trim() || 'Cristal'}</span>
          <span>líquido</span>
        </p>
      </div>

      <div className="lgd__bar">
        <LiquidGlass as="label" variant="pill" className="lgd__search" {...look}>
          <Icon d={SEARCH_PATH} size={16} />
          <input ref={search} type="search" placeholder="Buscar…" aria-label="Escribe: el texto aparece detrás del cristal" maxLength={12} autoComplete="off" spellCheck={false} value={text} onChange={(event) => setText(event.target.value)} />
          <kbd aria-hidden="true">Ctrl K</kbd>
        </LiquidGlass>
        <LiquidGlass variant="pill" className="lgd__tools" {...look}>
          <Toolbar orientation="horizontal" aria-label="Superficie de la lente" value={surface} onChange={(value) => setSurface(value as SurfaceValue)}>
            {SURFACE_TOOLS.map((tool) => (
              <button key={tool.value} type="button" data-mk-tool={tool.value} aria-label={tool.label}>
                <Icon d={tool.path} size={20} />
              </button>
            ))}
          </Toolbar>
        </LiquidGlass>
      </div>

      <LiquidGlass
        ref={lens}
        instanceRef={lensGlass}
        variant="circle"
        className="lgd__lens"
        movable
        label="Lente: arrástrala o muévela con las flechas"
        data-customize-target=""
        style={{ ['--mk-liquid-size' as string]: `${LENS_SIZES[size]}px` }}
        onMove={readout}
        {...lensLook}
      />

      <div className="lgd__actions" style={{ gridRow: 3 }}>
        <LiquidGlass as="button" variant="button" className="mk-liquid-glass--pill" onClick={center} {...look}>
          <Icon d={CENTER_PATH} size={16} />
          <span className="lgd__center-label">Centrar</span>
        </LiquidGlass>
        <LiquidGlass as="button" variant="button" className="mk-liquid-glass--circle" aria-label="Lente más pequeña" onClick={() => resize(-1)} disabled={size === 0} {...look}>
          <Icon d={MINUS_PATH} />
        </LiquidGlass>
        <LiquidGlass as="button" variant="button" className="mk-liquid-glass--circle" aria-label="Lente más grande" onClick={() => resize(1)} disabled={size === LENS_SIZES.length - 1} {...look}>
          <Icon d={PLUS_PATH} />
        </LiquidGlass>
        <LiquidGlass as="p" variant="pill" className="lgd__readout" aria-live="polite" {...look}>
          <b>x</b>&nbsp;<output ref={outX}>0</output>&nbsp;&nbsp;<b>y</b>&nbsp;<output ref={outY}>0</output>
        </LiquidGlass>
      </div>
    </div>
  );
}
