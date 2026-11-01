export const demoPaths = {
  cursor: 'm5 3 14 9-7 1-3 7z',
  pencil: 'm4 16 12-12 4 4L8 20H4zM14 6l4 4',
  fill: 'm4 12 8-8 8 8-8 8zM4 12h16M20 16s-2 3-2 4a2 2 0 0 0 4 0c0-1-2-4-2-4',
  eraser: 'm4 14 9-10 7 7-9 10H9zM7 11l7 7M10 21h11',
  plus: 'M12 4v16M4 12h16',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  download: 'M12 3v13m-6-6 6 6 6-6M4 19v2h16v-2',
  settings: 'M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1zM9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
};
export type DemoIconName = keyof typeof demoPaths;
export function DemoIcon({ name }: { name: DemoIconName }) { return <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={demoPaths[name]} /></svg>; }
export const tools = [{ value: 'cursor', label: 'Seleccionar' }, { value: 'pencil', label: 'Dibujar' }, { value: 'fill', label: 'Rellenar' }, { value: 'eraser', label: 'Borrar' }] as const;
export const actions = [{ value: 'plus', label: 'Crear' }, { value: 'grid', label: 'Explorar' }, { value: 'download', label: 'Descargar' }, { value: 'settings', label: 'Ajustes' }] as const;
