export interface Resena {
  name: string;
  stars: number;
  text: string;
  /** Producto que pidió (id de menu.ts), para la vista previa al pasar el puntero. */
  order: string;
  local: string;
}

// Reseñas de ejemplo: smashy es una marca ficticia.
export const RESENAS: Resena[] = [
  { name: 'Mariana G.', stars: 5, text: 'La costra de la carne es otra cosa. Volví al día siguiente.', order: 'clasica', local: 'Roma Norte' },
  { name: 'Diego R.', stars: 5, text: 'La Ácida es mi nueva obsesión, y eso que no soy veggie.', order: 'la-acida', local: 'Condesa' },
  { name: 'Sofía L.', stars: 4, text: 'Pedí para la oficina y llegó caliente. Las papas, perfectas.', order: 'papas-smash', local: 'Centro' },
  { name: 'Andrés P.', stars: 5, text: 'Doble Pecado: no apta para dietas, apta para la felicidad.', order: 'doble-pecado', local: 'Roma Norte' },
  { name: 'Valeria M.', stars: 5, text: 'Ambiente divertido, servicio rápido y la malteada vale cada peso.', order: 'malteada-vainilla', local: 'Condesa' },
  { name: 'Iván C.', stars: 5, text: 'La BBQ Ranchera con champiñones es de otro planeta.', order: 'bbq-ranchera', local: 'Centro' },
  { name: 'Lucía F.', stars: 4, text: 'Reservé por la web en un minuto y nos tenían la mesa lista.', order: 'hongos-suizo', local: 'Roma Norte' },
  { name: 'Tomás V.', stars: 5, text: 'Fuego Lento pica lo justo. El chipotle con miel, adictivo.', order: 'fuego-lento', local: 'Condesa' },
  { name: 'Regina S.', stars: 5, text: 'Las papas con queso y chorizo merecen su propio altar.', order: 'papas-queso', local: 'Centro' },
];
