/** Fake team tasks and a fake request, shared by both demos. */
export interface Task {
  id: string;
  title: string;
  owner: string;
  initials: string;
  tag: string;
}

export const TASKS: Task[] = [
  { id: 't1', title: 'Revisar el presupuesto del trimestre', owner: 'Ana Gómez', initials: 'AG', tag: 'Finanzas' },
  { id: 't2', title: 'Enviar la propuesta al cliente', owner: 'Luis Ortega', initials: 'LO', tag: 'Ventas' },
  { id: 't3', title: 'Corregir el filtro de la tabla', owner: 'Marta Ruiz', initials: 'MR', tag: 'Producto' },
  { id: 't4', title: 'Preparar la demo del jueves', owner: 'Iván Peña', initials: 'IP', tag: 'Equipo' },
];

export type LoadMode = 'ok' | 'error' | 'empty';

/** What each button asks for: «Error» fails the first time, so «Reintentar» can show the way back. */
export function fakeLoad(mode: LoadMode, attempt: number): Promise<Task[]> {
  return new Promise((resolve, reject) =>
    setTimeout(() => {
      if (mode === 'error' && attempt === 1) reject(new Error('sin conexión'));
      else resolve(mode === 'empty' ? [] : TASKS);
    }, 1200),
  );
}

export const STATUS_TEXT = { loading: 'Cargando', error: 'Con error', empty: 'Vacío', ready: 'Listo' } as const;

/** The built-in panels' texts for this list. */
export const LABELS = {
  loading: 'Cargando tareas…',
  errorTitle: 'No pudimos cargar las tareas',
  errorDescription: 'Revisa tu conexión e inténtalo otra vez.',
  retry: 'Reintentar',
};

export const emptyDetail = () => ({
  title: 'Sin tareas pendientes',
  description: 'Cuando alguien te asigne una, aparecerá aquí.',
  illustration: 'inbox' as const,
  actions: [{ id: 'reload', label: 'Cargar de nuevo' }],
});
