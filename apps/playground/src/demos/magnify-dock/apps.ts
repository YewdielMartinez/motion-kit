/** The apps of the dock demo (shared by the React and the vanilla demo). Tiles are token gradients, so they follow every theme. */
export interface DemoApp {
  value: string;
  label: string;
  icon: string;
  /** Tile background and glyph colour, from the theme tokens. */
  tile: string;
  color: string;
  /** One line for the app's window. */
  blurb: string;
  stat: string;
}

const inverse = 'linear-gradient(160deg, var(--mk-text), color-mix(in srgb, var(--mk-text) 74%, var(--mk-bg)))';
const tonal = 'linear-gradient(160deg, var(--mk-surface-5), var(--mk-surface-3))';
const deep = 'linear-gradient(160deg, color-mix(in srgb, var(--mk-surface-5) 70%, var(--mk-text)), var(--mk-surface-4))';
const soft = 'linear-gradient(160deg, var(--mk-accent-soft), color-mix(in srgb, var(--mk-accent-soft) 62%, var(--mk-bg)))';
const second = 'linear-gradient(160deg, var(--mk-secondary-soft), color-mix(in srgb, var(--mk-secondary-soft) 55%, var(--mk-bg)))';

export const APPS: DemoApp[] = [
  { value: 'archivos', label: 'Archivos', icon: 'folder', tile: inverse, color: 'var(--mk-bg)', blurb: 'Tus documentos, ordenados por fecha.', stat: '128 elementos' },
  { value: 'navegador', label: 'Navegador', icon: 'explore', tile: tonal, color: 'var(--mk-text)', blurb: 'Tres pestañas abiertas, ninguna olvidada.', stat: '3 pestañas' },
  { value: 'mensajes', label: 'Mensajes', icon: 'chat_bubble', tile: soft, color: 'var(--mk-on-accent-soft)', blurb: 'Lucía: «¿Lo vemos mañana?»', stat: '2 sin leer' },
  { value: 'correo', label: 'Correo', icon: 'mail', tile: deep, color: 'var(--mk-text)', blurb: 'Bandeja al día. Nada urgente.', stat: '0 pendientes' },
  { value: 'fotos', label: 'Fotos', icon: 'photo_library', tile: second, color: 'var(--mk-on-secondary-soft)', blurb: 'Recuerdos de este mes, listos para compartir.', stat: '46 fotos' },
  { value: 'musica', label: 'Música', icon: 'music_note', tile: tonal, color: 'var(--mk-text)', blurb: 'Sonando: «Luz de tarde».', stat: '2:14 / 3:40' },
  { value: 'notas', label: 'Notas', icon: 'edit_note', tile: inverse, color: 'var(--mk-bg)', blurb: 'Comprar café · Revisar el dock · Llamar.', stat: '3 notas' },
];

export const TRASH: DemoApp = { value: 'papelera', label: 'Papelera', icon: 'delete', tile: deep, color: 'var(--mk-text)', blurb: 'La papelera está vacía.', stat: 'Vacía' };

/** The short vertical dock of the full page. */
export const SIDE: DemoApp[] = [APPS[0]!, APPS[2]!, APPS[4]!, APPS[6]!];

export const byValue = (value: string) => [...APPS, TRASH].find((app) => app.value === value);
