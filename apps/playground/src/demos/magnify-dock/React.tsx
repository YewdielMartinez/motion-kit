import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { MagnifyDock } from '@yewdiel21/motion-kit/react';
import { blurIn, blurOut, rollDigits } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import { APPS, TRASH, byValue } from './apps';
import './demo.css';

const ITEMS = [
  ...APPS.map(({ value, label, icon, tile, color }) => ({ value, label, icon, tile, color })),
  { label: '', separator: true },
  { value: TRASH.value, label: TRASH.label, icon: TRASH.icon, tile: TRASH.tile, color: TRASH.color },
];

const clock = () => new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

function Window({ value, index, count, front, closing, onClose, onFocus, onGone }: { value: string; index: number; count: number; front: boolean; closing: boolean; onClose: () => void; onFocus: () => void; onGone: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const app = byValue(value)!;
  useLayoutEffect(() => {
    blurIn(ref.current, { from: 'pop' });
  }, []);
  useLayoutEffect(() => {
    if (!closing) return;
    if (!blurOut(ref.current, { to: 'down', onComplete: onGone })) onGone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closing]);
  return (
    <article
      ref={ref}
      className="dock-win"
      data-front={front || undefined}
      style={{ '--i': index, '--n': count - 1, zIndex: index + 1 } as CSSProperties}
      aria-label={app.label}
      onPointerDown={onFocus}
    >
      <header className="dock-win__head">
        {app.label}
        <button type="button" className="dock-win__close" aria-label={`Cerrar ${app.label}`} onClick={onClose}>
          <span className="mk-icon" aria-hidden="true">close</span>
        </button>
      </header>
      <div className="dock-win__body">
        <span className="dock-win__tile" style={{ '--tile': app.tile, '--glyph': app.color } as CSSProperties}>
          <span className="mk-icon" aria-hidden="true">{app.icon}</span>
        </span>
        <div>
          <p>{app.blurb}</p>
          <small>{app.stat}</small>
        </div>
      </div>
    </article>
  );
}

export default function Demo() {
  const c = useCustomize();
  // Windows in stacking order (last = front); closing ones stay until their exit ends.
  const [windows, setWindows] = useState<string[]>(['archivos']);
  const [closing, setClosing] = useState<string[]>([]);
  // The server has no clock of the visitor: both first renders agree, then it ticks.
  const [time, setTime] = useState('--:--');
  const countRef = useRef<HTMLSpanElement>(null);
  const appRef = useRef<HTMLElement>(null);
  const open = windows.filter((value) => !closing.includes(value));
  const front = open[open.length - 1];
  const shown = useRef(open.length);
  // rollDigits owns this text after the first paint: React must not rewrite it first.
  const firstCount = useRef(open.length).current;

  useEffect(() => {
    setTime(clock());
    const id = setInterval(() => setTime(clock()), 15000);
    return () => clearInterval(id);
  }, []);
  useLayoutEffect(() => {
    if (shown.current === open.length) return;
    rollDigits(countRef.current, String(open.length), open.length > shown.current ? 1 : -1);
    shown.current = open.length;
  }, [open.length]);
  useLayoutEffect(() => {
    blurIn(appRef.current, { from: 'soft', duration: 0.35 });
  }, [front]);

  const raise = (value: string) => setWindows((all) => [...all.filter((v) => v !== value), value]);

  return (
    <div className="dock-demo">
      <section className="dock-desk" data-dock={(c.position as string) ?? 'bottom'} aria-label="Escritorio de ejemplo">
        <header className="dock-desk__bar">
          <span className="mk-icon" aria-hidden="true">blur_on</span>
          <strong className="dock-desk__app" ref={appRef} aria-live="polite">{front ? byValue(front)?.label : 'Escritorio'}</strong>
          <span className="dock-desk__menu">Archivo · Edición · Ver</span>
          <span className="dock-desk__status">
            <span className="dock-desk__count" aria-label={`${open.length} apps abiertas`}>
              <span ref={countRef}>{firstCount}</span> {open.length === 1 ? 'abierta' : 'abiertas'}
            </span>
            <span>{time}</span>
          </span>
        </header>
        <div className="dock-desk__screen">
          {windows.length === 0 && (
            <p className="dock-desk__empty">
              <strong>Escritorio vacío</strong>
              Pasa el puntero por el dock y abre una app, o usa <kbd>Tab</kbd> y las flechas.
            </p>
          )}
          {windows.map((value, index) => (
            <Window
              key={value}
              value={value}
              index={index}
              count={windows.length}
              front={value === front}
              closing={closing.includes(value)}
              onFocus={() => raise(value)}
              onClose={() => setClosing((all) => [...all, value])}
              onGone={() => {
                setWindows((all) => all.filter((v) => v !== value));
                setClosing((all) => all.filter((v) => v !== value));
              }}
            />
          ))}
        </div>
        <MagnifyDock
          data-customize-target=""
          className="dock-desk__dock"
          label="Apps"
          items={ITEMS}
          open={open}
          onSelect={({ value }) => {
            setClosing((all) => all.filter((v) => v !== value));
            raise(value);
          }}
          position={(c.position as 'bottom' | 'left' | 'right') ?? 'bottom'}
          magnification={(c.magnification as number) ?? 1.8}
          distance={(c.distance as number) ?? 140}
          spring={(c.spring as number) ?? 0.14}
          labelPosition={(c.labelPosition as 'auto') ?? 'auto'}
          indicator={(c.indicator as boolean) ?? true}
          bounce={(c.bounce as boolean) ?? true}
          variant={(c.variant as 'glass' | 'solid') ?? 'glass'}
          baseSize={c.baseSize as number | undefined}
          gap={c.gap as number | undefined}
          panelPadding={c.panelPadding as number | undefined}
          radius={c.radius as number | undefined}
          panelColor={c.panelColor as string | undefined}
          borderColor={c.borderColor as string | undefined}
          tileColor={c.tileColor as string | undefined}
          iconColor={c.iconColor as string | undefined}
          indicatorColor={c.indicatorColor as string | undefined}
          labelColor={c.labelColor as string | undefined}
          labelTextColor={c.labelTextColor as string | undefined}
        />
      </section>
    </div>
  );
}
