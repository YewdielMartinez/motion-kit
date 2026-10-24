export interface Resena {
  name: string;
  stars: number;
  text: string;
}

export const RESENAS: Resena[] = [
  { name: 'Mariana G.', stars: 5, text: 'La costra de la carne es otra cosa. Volví al día siguiente.' },
  { name: 'Diego R.', stars: 5, text: 'La Ácida es mi nueva obsesión, y eso que no soy veggie.' },
  { name: 'Sofía L.', stars: 4, text: 'Pedí para la oficina y llegó caliente. Las papas, perfectas.' },
  { name: 'Andrés P.', stars: 5, text: 'Doble Pecado: no apta para dietas, apta para la felicidad.' },
  { name: 'Valeria M.', stars: 5, text: 'Ambiente divertido, servicio rápido y la malteada vale cada peso.' },
];
