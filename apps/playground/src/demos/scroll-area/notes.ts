/** The release notes the scroll-area demo scrolls (shared by the React and the vanilla demo). */
export const NOTES = [
  { id: 'inicio', title: 'Una barra con la línea del kit', text: 'La barra del sistema desaparece y en su lugar queda una píldora fina que solo se ve cuando hace falta: al pasar el puntero por el área o al desplazarte.' },
  { id: 'pildora', title: 'La píldora crece', text: 'Acércate al borde derecho: aparece el carril tonal y la píldora pasa de 6 a 10 px con la curva swing. Si te alejas, vuelve a su tamaño sin esperar a que termine.' },
  { id: 'arrastre', title: 'Arrastre sin retraso', text: 'Agarra la píldora: se presiona, toma el color de acento y sigue al puntero en el mismo fotograma. Al soltarla vuelve a su tono neutro.' },
  { id: 'carril', title: 'Un clic en el carril', text: 'Pulsa en cualquier punto del carril y el contenido se desliza hasta allí. Si giras la rueda, tocas o pulsas una tecla a medio camino, el movimiento se detiene y tú tomas el control.' },
  { id: 'horizontal', title: 'También en horizontal', text: 'Cada eje tiene su barra y solo aparece si ese eje desborda. Desliza la fila de abajo hacia los lados.', strip: true },
  { id: 'fundidos', title: 'Bordes que se funden', text: 'Cuando hay contenido más allá de un borde, ese borde se funde con una máscara tan profunda como lo que queda oculto, hasta 24 px. Arriba del todo, el borde superior queda nítido.' },
  { id: 'teclado', title: 'Teclado y tacto intactos', text: 'El área sigue usando el desplazamiento nativo: Tab la enfoca, las flechas, Re Pág y Av Pág la recorren, y en el móvil conserva la inercia del sistema.' },
  { id: 'reducido', title: 'Movimiento reducido', text: 'Con movimiento reducido no hay crecimientos ni deslizamientos: la barra aparece y salta a su sitio, y todas las funciones siguen ahí.' },
  { id: 'temas', title: 'Todos los temas', text: 'Los colores salen de los tokens --mk-*: el texto al 32 % para la píldora, al 6 % para el carril y el acento solo mientras arrastras. Funciona igual en OLED, en claro y en el resto de temas.' },
  { id: 'select', title: 'Dentro de Select', text: 'El menú de Select ya usa esta barra: abre «Ir a» y desplázate por la lista. La barra respeta las esquinas redondeadas del menú.' },
  { id: 'arriba', title: 'Volver arriba', text: 'Tras bajar una pantalla aparece una píldora con una flecha. Un clic te lleva al principio y el foco se queda dentro del área.' },
  { id: 'final', title: 'Fin de las notas', text: 'Eso es todo en esta versión. Usa «Volver arriba» para empezar de nuevo.' },
] as const;

export const STRIP = [
  { name: 'Select', note: 'Menú con barra' },
  { name: 'Command search', note: 'Resultados largos' },
  { name: 'Dialog', note: 'Cuerpo desplazable' },
  { name: 'Data table', note: 'Columnas anchas' },
  { name: 'Menu', note: 'Muchas acciones' },
  { name: 'Drawer', note: 'Paneles laterales' },
  { name: 'Code block', note: 'Líneas largas' },
] as const;

export const VISIBILITY = [
  { value: 'hover', label: 'Al pasar el puntero', note: 'Las barras aparecen al pasar el puntero por el área o al desplazarte.' },
  { value: 'scroll', label: 'Al desplazar', note: 'Las barras solo aparecen mientras te desplazas (o con el puntero sobre ellas).' },
  { value: 'always', label: 'Siempre', note: 'Las barras se quedan visibles mientras haya contenido oculto.' },
] as const;
