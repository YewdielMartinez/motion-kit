import { SCENES } from '../_shared/scenes';

export const PUBLISH_LABELS = { primary: 'Publicar', secondary: 'Cancelar', confirm: 'Sí, publicar', loading: 'Publicando', success: 'Publicado', error: 'No se pudo publicar' };

/* bloom 1: photos that come out of the button (stack). The art is the playground's own inline SVG. */
const NAMES = ['sierra.jpg', 'lago.jpg', 'pinar.jpg', 'duna.jpg', 'costa.jpg'];
const PICKED = [0, 1, 2, 3, 5];
export const PHOTOS = PICKED.map((scene, i) => ({ id: `foto-${i + 1}`, label: NAMES[i]!, sublabel: SCENES[scene]!.caption, image: SCENES[scene]!.src, removable: true }));
export const PHOTO_LABELS = {
  primary: 'Sin fotos|Subir {count} foto|Subir {count} fotos',
  header: 'No queda ninguna foto|{count} foto para «Viaje a la sierra»|{count} fotos para «Viaje a la sierra»',
  loading: 'Subiendo {percent} %',
  success: 'Subidas',
  error: 'No se pudo subir',
  empty: 'Has quitado todas las fotos.',
};

/* bloom 2: reply to everyone. Fictional people; the list and the outside address are warnings. */
export const RECIPIENTS = [
  { id: 'lucia', label: 'Lucía Ortega', sublabel: 'remitente', initials: 'LO', removable: true },
  { id: 'tomas', label: 'Tomás Rivera', sublabel: 'cc', initials: 'TR', removable: true },
  { id: 'dani', label: 'Daniela Paz', sublabel: 'cc', initials: 'DP', removable: true },
  { id: 'marina', label: 'Marina Iglesias', sublabel: 'cc', initials: 'MI', removable: true },
  { id: 'producto', label: 'Equipo de producto', sublabel: 'lista, 12 personas', icon: 'groups', tone: 'warn' as const, count: 12, removable: true },
  { id: 'joaquin', label: 'Joaquín Rey', sublabel: 'fuera de la empresa', initials: 'JR', tone: 'warn' as const, removable: true },
];
export const REPLY_LABELS = {
  primary: 'Responder a todos',
  sublabel: 'Nadie|{count} persona|{count} personas',
  header: 'No llega a nadie|Llega a {count} persona|Llega a {count} personas',
  loading: 'Enviando',
  success: 'Enviado',
  error: 'No se pudo enviar',
  empty: 'Sin destinatarios.',
};
export const REPLY_ACTIONS = [{ id: 'reply', label: 'Responder', icon: 'reply' }];

/** A request that takes a moment (and fails for locked files). */
export const request = (fail = false, ms = 900) => new Promise<void>((resolve, reject) => setTimeout(() => (fail ? reject(new Error('locked')) : resolve()), ms));

/** An upload that reports its progress (0 to 1) in uneven steps, like a real one. */
export const upload = (progress: (value: number) => void, ms = 1700) =>
  new Promise<void>((resolve) => {
    const start = performance.now();
    const step = () => {
      const t = Math.min(1, (performance.now() - start) / ms);
      progress(1 - Math.pow(1 - t, 1.6));
      if (t < 1) setTimeout(step, 110 + Math.random() * 90);
      else resolve();
    };
    step();
  });

export const clock = () => new Intl.DateTimeFormat('es', { hour: '2-digit', minute: '2-digit' }).format(new Date());
