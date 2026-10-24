import { useId, useRef, useState } from 'react';
import { useActionButton, useDetails, useFilmHero, useTrailer } from '@yewdiel21/motion-kit/react';
import './cinematic.css';

function FilmButton({ trailerId }: { trailerId: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  useActionButton(ref, { variant: 'film' });
  return <button ref={ref} type="button" className="mk-action-button" data-mk-open={trailerId}><span data-mk-action-label="">Watch trailer ↗</span></button>;
}
export default function CinematicDemo() {
  const id = `film-${useId().replace(/[^a-z0-9]/gi, '')}`;
  const hero = useRef<HTMLElement>(null);
  const awards = useRef<HTMLDetailsElement>(null);
  const trailer = useRef<HTMLDialogElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  useFilmHero(hero);
  useDetails(awards);
  useTrailer(trailer);
  useActionButton(nextButton);
  const [next, setNext] = useState(0);
  const titles = ['The long way home', 'After the last light', 'Somewhere, slowly'];
  return <>
    <div className="cinema-demo" data-mk-scroll-root="">
      <nav className="cinema-demo__nav" aria-label="Secciones de la película"><strong>MK</strong><a href={`#${id}-story`}>The story</a><a href={`#${id}-next`}>Up next</a></nav>
      <section className="mk-film-hero" ref={hero}>
        <div className="mk-film-hero__credits">
          <p className="mk-film-hero__eyebrow">An original motion study / No. 01</p>
          <h2 className="mk-film-hero__title"><span className="mk-film-hero__mask"><span data-mk-film-line="">Something</span></span><span className="mk-film-hero__mask"><span data-mk-film-line="">in the air</span></span></h2>
          <span data-mk-film-rule="" />
          <p className="cinema-demo__people"><span>Directed by</span> The curious ones &nbsp; <span>Written by</span> A wandering mind<br /><span>Starring</span> A quiet valley, an open road, and a little courage</p>
          <dl className="mk-film-hero__metadata"><div><dt>Year</dt><dd>2026</dd></div><div><dt>Genre</dt><dd>A short story about going somewhere</dd></div><div><dt>Runtime</dt><dd>00:06</dd></div></dl>
        </div>
        <div className="mk-film-hero__visual">
          <img className="mk-film-hero__media" src="/cinematic/landscape.svg" alt="Ilustración original de un camino entre montañas verdes" width="1400" height="850" />
          <div className="mk-film-hero__caption"><blockquote>Take the<br />long way home.</blockquote><FilmButton trailerId={`${id}-trailer`} /></div>
        </div>
      </section>
      <section className="cinema-demo__synopsis" id={`${id}-story`}>
        <p>A road, a feeling, a place you almost remember. Sometimes the longest way is the one that brings you back.</p>
        <details className="cinema-demo__awards" ref={awards}><summary>Selected moments · 3 awards</summary><div data-mk-details-content=""><ul><li>Best quiet moment<br />Imaginary Film Club</li><li>Most scenic route<br />Weekend Festival</li><li>A little courage<br />The audience</li></ul></div></details>
      </section>
      <section className="cinema-demo__next" id={`${id}-next`}>
        <p>Up next / A new point of view</p><h3>{titles[next]}</h3><div className="cinema-demo__disc" aria-hidden="true"><span>Motion<br />Pictures</span></div>
        <label className="sr-only" htmlFor={`${id}-select`}>Siguiente producción</label><select id={`${id}-select`} value={next} onChange={event => setNext(Number(event.target.value))}>{titles.map((title, index) => <option key={title} value={index}>{title}</option>)}</select><br />
        <button className="mk-action-button" type="button" ref={nextButton} onClick={() => setNext(index => (index + 1) % titles.length)}>Next production ↗</button><p className="cinema-demo__status" role="status">0{next + 1} / 03</p>
      </section>
    </div>
    <dialog className="mk-trailer" id={`${id}-trailer`} ref={trailer}>
      <header className="mk-trailer__header"><h2 className="mk-trailer__title" data-mk-part="title">Something in the air — Motion study</h2><button type="button" data-mk-part="close" aria-label="Cerrar trailer">✕</button></header>
      <div data-mk-trailer-stage="">
      <video controls playsInline preload="metadata" poster="/cinematic/landscape.svg"><source src="/cinematic/motion-study.webm" type="video/webm" /><track kind="captions" src="/cinematic/captions.vtt" srcLang="es" label="Español" default /></video>
      <div className="mk-trailer__controls">
        <button type="button" data-mk-trailer-play="" aria-label="Reproducir"><svg viewBox="0 0 24 24" aria-hidden="true"><path className="mk-trailer__play-icon" d="M7 4v16l13-8z" /><path className="mk-trailer__pause-icon" d="M6 4h4v16H6zm8 0h4v16h-4z" /></svg></button>
        <output data-mk-trailer-time="">00:00 / 00:00</output><input type="range" data-mk-trailer-seek="" aria-label="Posición del video" />
        <button type="button" data-mk-trailer-mute="" aria-label="Silenciar">♪</button><input type="range" data-mk-trailer-volume="" aria-label="Volumen" />
        <button type="button" data-mk-trailer-captions="" aria-label="Subtítulos">CC</button><button type="button" data-mk-trailer-fullscreen="" aria-label="Pantalla completa">⛶</button>
      </div>
      </div>
      <p data-mk-trailer-status="" role="status" />
    </dialog>
  </>;
}
