/** Files of the demo list (shared by the Vanilla and React demos). `locked` fails on delete. */
export const FILES = [
  { id: 'propuesta', name: 'propuesta-q4.pdf', kind: 'PDF', meta: '2,4 MB · hace 2 h' },
  { id: 'contrato', name: 'contrato-firmado.pdf', kind: 'PDF', meta: 'Protegido · solo lectura', locked: true },
  { id: 'logo', name: 'logo-final.svg', kind: 'SVG', meta: '86 KB · ayer' },
] as const;

export type DemoFile = (typeof FILES)[number];

export const DELETE_LABELS = { primary: 'Eliminar', secondary: 'Cancelar', confirm: 'Sí, eliminar', loading: 'Eliminando', success: 'Eliminado', error: 'Está protegido' };
export const PUBLISH_LABELS = { primary: 'Publicar', secondary: 'Cancelar', confirm: 'Sí, publicar', loading: 'Publicando', success: 'Publicado', error: 'No se pudo publicar' };

/** A request that takes a moment (and fails for locked files). */
export const request = (fail = false, ms = 900) => new Promise<void>((resolve, reject) => setTimeout(() => (fail ? reject(new Error('locked')) : resolve()), ms));

export const clock = () => new Intl.DateTimeFormat('es', { hour: '2-digit', minute: '2-digit' }).format(new Date());
