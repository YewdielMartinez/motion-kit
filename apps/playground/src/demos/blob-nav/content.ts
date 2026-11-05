/** Sections of the demo site and figures of the compact switch, shared by the Vanilla and React demos. */
export const SECTIONS = [
  { label: 'Inicio', title: 'Interfaces que se sienten vivas', copy: 'Movimiento con intención para productos digitales.', chips: ['Diseño', 'Motion', 'Código'] },
  { label: 'Trabajo', title: 'Proyectos seleccionados', copy: 'Doce lanzamientos este año, de la idea al último detalle.', chips: ['12 proyectos', '4 países', 'Fintech', 'Salud'] },
  { label: 'Estudio', title: 'Un equipo pequeño y curioso', copy: 'Diseño, código y movimiento en la misma mesa.', chips: ['6 personas', 'Remoto', 'Desde 2019'] },
  { label: 'Contacto', title: 'Hablemos de tu proyecto', copy: 'hola@estudio.mx · respondemos en menos de 24 h.', chips: ['Escríbenos', 'Agenda una llamada'] },
] as const;

export const RANGES = [
  { label: 'Día', visits: '1.240' },
  { label: 'Semana', visits: '8.930' },
  { label: 'Mes', visits: '36.410' },
] as const;

export const pad = (n: number) => String(n + 1).padStart(2, '0');
