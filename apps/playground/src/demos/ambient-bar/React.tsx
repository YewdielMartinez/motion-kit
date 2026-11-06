import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AmbientBar, ScrollArea, Select } from '@yewdiel21/motion-kit/react';
import { blurIn, press, type ScrollAreaInstance } from '@yewdiel21/motion-kit';
import { useCustomize } from '../../lib/use-customize';
import { AVATAR, CLIPS, POSTERS, ROOM_NOTES, ROOM_SOURCES, ROOM_TABS, SAVED_AT_START, TABS, byId, runTrailer, type Poster } from './feed';
import './demo.css';

function Card({ poster, saved, onToggle }: { poster: Poster; saved: boolean; onToggle: (id: string, element: HTMLElement) => void }) {
  return (
    <button type="button" className="ambient-poster" aria-pressed={saved} aria-label={`${poster.title}, guardar en Mi lista`} onClick={(event) => onToggle(poster.id, event.currentTarget)}>
      <img src={poster.art} alt="" draggable={false} />
      <span className="ambient-poster__mark" aria-hidden="true"><span className="mk-icon">check</span></span>
      <span className="ambient-poster__title">{poster.title}</span>
    </button>
  );
}

function Grid({ posters, saved, onToggle }: { posters: Poster[]; saved: string[]; onToggle: (id: string, element: HTMLElement) => void }) {
  return <div className="ambient-grid">{posters.map((poster) => <Card key={poster.id} poster={poster} saved={saved.includes(poster.id)} onToggle={onToggle} />)}</div>;
}

function Feed({ tab, saved, query, onQuery, onToggle }: { tab: string; saved: string[]; query: string; onQuery: (query: string) => void; onToggle: (id: string, element: HTMLElement) => void }) {
  if (tab === 'clips') {
    return (
      <>
        <h3 className="ambient-feed__title">Clips</h3>
        <div className="ambient-clips">
          {CLIPS.map((clip) => (
            <article className="ambient-clip" key={clip.id}>
              <img src={byId(clip.id)!.art} alt="" draggable={false} />
              <span className="ambient-clip__play" aria-hidden="true"><span className="mk-icon">play_arrow</span></span>
              <div className="ambient-clip__copy">{clip.title}<small>{clip.time}</small></div>
            </article>
          ))}
        </div>
      </>
    );
  }
  if (tab === 'buscar') {
    const needle = query.trim().toLowerCase();
    const found = POSTERS.filter((poster) => `${poster.title} ${poster.meta}`.toLowerCase().includes(needle));
    return (
      <>
        <h3 className="ambient-feed__title">Buscar</h3>
        <div className="ambient-search">
          <label className="mk-field"><span className="mk-field__label">Título o género</span><input type="search" autoComplete="off" value={query} onChange={(event) => onQuery(event.target.value)} /></label>
        </div>
        <div>{found.length ? <Grid posters={found} saved={saved} onToggle={onToggle} /> : <p className="ambient-empty"><strong>Sin resultados</strong>Prueba con otro título o género.</p>}</div>
      </>
    );
  }
  if (tab === 'perfil') {
    return (
      <>
        <div className="ambient-profile">
          <img src={AVATAR} alt="" />
          <div><strong>Alex Rivera</strong><span>{saved.length === 1 ? '1 título' : `${saved.length} títulos`} en Mi lista</span></div>
        </div>
        <div>{saved.length ? <Grid posters={saved.map((id) => byId(id)!)} saved={saved} onToggle={onToggle} /> : <p className="ambient-empty"><strong>Tu lista está vacía</strong>Toca un cartel en Inicio para guardarlo.</p>}</div>
      </>
    );
  }
  const lead = POSTERS[0]!;
  const leadSaved = saved.includes(lead.id);
  return (
    <>
      <h3 className="ambient-feed__title">Para ti</h3>
      <article className="ambient-hero">
        <img src={lead.art} alt="" draggable={false} />
        <div className="ambient-hero__copy">
          <div><strong>{lead.title}</strong><small>{lead.meta}</small></div>
          <button type="button" className="ambient-hero__save" aria-pressed={leadSaved} onClick={(event) => onToggle(lead.id, event.currentTarget)}>{leadSaved ? 'En Mi lista' : 'Mi lista'}</button>
        </div>
      </article>
      <section className="ambient-feed__row"><h4>Tendencias</h4><Grid posters={POSTERS.slice(1, 7)} saved={saved} onToggle={onToggle} /></section>
      <section className="ambient-feed__row"><h4>Recién llegados</h4><Grid posters={POSTERS.slice(6)} saved={saved} onToggle={onToggle} /></section>
    </>
  );
}

function Room({ customize }: { customize: ReturnType<typeof useCustomize> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const note = useRef<HTMLParagraphElement>(null);
  const [input, setInput] = useState('trailer');
  const [panel, setPanel] = useState('ver');
  const trailer = input === 'trailer';
  useEffect(() => {
    if (trailer && canvas.current) return runTrailer(canvas.current);
    return undefined;
  }, [trailer]);
  return (
    <section className="ambient-room" aria-label="La barra toma la luz de una pantalla">
      <Select label="Fuente" options={ROOM_SOURCES} value={input} onChange={setInput} />
      <div className="ambient-room__screen">
        <canvas ref={canvas} width={640} height={360} role="img" aria-label="Tráiler: luces de colores en movimiento" hidden={!trailer} />
        <img ref={image} alt="" hidden={trailer} src={trailer ? undefined : byId(input)!.art} />
      </div>
      <p className="ambient-room__note" aria-live="polite" ref={note}>{ROOM_NOTES[panel]}</p>
      <AmbientBar
        data-customize-target=""
        mode={(customize.mode as 'nav' | 'tabs') ?? 'tabs'}
        label="Reproductor"
        items={ROOM_TABS}
        value={panel}
        onChange={(value) => {
          setPanel(value);
          blurIn(note.current, { from: 'soft', duration: 0.35 });
        }}
        source={trailer ? canvas : image}
        sampleRate={(customize.sampleRate as number) ?? 4}
        position={(customize.position as 'absolute') ?? 'absolute'}
      />
    </section>
  );
}

export default function Demo() {
  const c = useCustomize();
  const [tab, setTab] = useState('inicio');
  const [saved, setSaved] = useState(SAVED_AT_START);
  const [query, setQuery] = useState('');
  const [clipsSeen, setClipsSeen] = useState(false);
  const feed = useRef<HTMLDivElement>(null);
  const area = useRef<ScrollAreaInstance | null>(null);
  const firstTab = useRef(true);

  useLayoutEffect(() => {
    if (firstTab.current) {
      firstTab.current = false;
      return;
    }
    area.current?.scrollTo({ top: 0 }, { animate: false });
    if (feed.current) blurIn([...feed.current.children], { stagger: 0.04, duration: 0.4 });
  }, [tab]);

  const toggle = (id: string, element: HTMLElement) => {
    press(element);
    setSaved((all) => (all.includes(id) ? all.filter((item) => item !== id) : [...all, id]));
  };
  const items = TABS.map((item) => (item.value === 'perfil' ? { ...item, badge: saved.length } : item.value === 'clips' ? { ...item, badge: clipsSeen ? 0 : item.badge } : item));

  return (
    <div className="ambient-demo">
      <div className="ambient-demo__grid">
        <section className="ambient-phone" aria-label="App de ejemplo con la barra sobre el contenido">
          <ScrollArea className="ambient-phone__scroll" fade={false} label="Contenido" instanceRef={area} data-ambient-scroll="react">
            <div className="ambient-feed" role="tabpanel" aria-label={TABS.find((item) => item.value === tab)?.label} ref={feed}>
              <Feed tab={tab} saved={saved} query={query} onQuery={setQuery} onToggle={toggle} />
            </div>
          </ScrollArea>
          <AmbientBar
            data-customize-target=""
            mode={(c.mode as 'nav' | 'tabs') ?? 'tabs'}
            label="Secciones"
            items={items}
            value={tab}
            onChange={(value) => {
              setTab(value);
              if (value === 'clips') setClipsSeen(true);
            }}
            position={(c.position as 'absolute') ?? 'absolute'}
            hideOnScroll={(c.hideOnScroll as boolean) ?? false}
            scroller="[data-ambient-scroll='react']"
          />
        </section>
        <Room customize={c} />
      </div>
    </div>
  );
}
