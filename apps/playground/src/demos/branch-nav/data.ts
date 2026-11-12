import type { BranchNavOptions } from '@yewdiel21/motion-kit';

export type BranchNavItem = NonNullable<BranchNavOptions['items']>[number];

/** The docs menu of the first example (Material Symbols names as icons). */
export const DOCS: BranchNavItem[] = [
  {
    label: 'Primeros pasos',
    children: [
      { value: 'instalacion', label: 'Instalación', icon: 'download' },
      { value: 'inicio-rapido', label: 'Inicio rápido', icon: 'rocket_launch' },
      { value: 'configuracion', label: 'Configuración', icon: 'settings' },
      { value: 'temas', label: 'Temas', icon: 'palette' },
    ],
  },
  {
    label: 'Componentes',
    children: [
      { value: 'botones', label: 'Botones', icon: 'touch_app' },
      { value: 'tipografia', label: 'Tipografía', icon: 'match_case' },
      { value: 'capas', label: 'Capas', icon: 'layers' },
      { value: 'avisos', label: 'Avisos', icon: 'notifications' },
    ],
  },
];

/** What each docs page says. */
export const PAGES: Record<string, string> = {
  instalacion: 'Añade el paquete con tu gestor y carga su CSS una vez en la raíz de la app.',
  'inicio-rapido': 'Crea tu primer componente en tres líneas: marcado, motor y destroy().',
  configuracion: 'Ajusta tiempos, curvas y tokens globales sin tocar cada componente.',
  temas: 'Diecinueve temas en claro y oscuro, o el tuyo generado desde un color.',
  botones: 'Píldoras con pulsación, estados de carga y confirmación.',
  tipografia: 'DM Sans variable con la escala de Material para títulos y cuerpo.',
  capas: 'Diálogos, menús y popovers que nacen del elemento que los abre.',
  avisos: 'Toasts apilados que entran con pop y se descartan deslizando.',
};

/** Flat order of the docs pages, for the previous / next buttons. */
export const ORDER = DOCS.flatMap((section) => (section.children ?? []).map((child) => ({ ...child, section: section.label })));

/** The settings menu of the second example: a leaf section, a disabled child and a long name (ellipsis + tooltip). */
export const SETTINGS: BranchNavItem[] = [
  {
    label: 'Cuenta',
    children: [
      { value: 'perfil', label: 'Perfil', icon: 'person' },
      { value: 'seguridad', label: 'Seguridad', icon: 'lock' },
      { value: 'sesiones', label: 'Sesiones', icon: 'devices' },
      { value: 'notificaciones', label: 'Notificaciones por correo y en el móvil', icon: 'notifications' },
    ],
  },
  {
    label: 'Proyecto',
    children: [
      { value: 'general', label: 'General', icon: 'tune' },
      { value: 'miembros', label: 'Miembros', icon: 'group' },
      { value: 'facturacion', label: 'Facturación', icon: 'credit_card', disabled: true },
    ],
  },
  { label: 'Ayuda', value: 'ayuda' },
];

/** Section label of a value in a menu. */
export const sectionOf = (items: BranchNavItem[], value: string) =>
  items.find((section) => section.value === value || section.children?.some((child) => child.value === value))?.label ?? '';

/** Label of a value in a menu. */
export const labelOf = (items: BranchNavItem[], value: string) => {
  for (const section of items) {
    if (section.value === value) return section.label;
    const child = section.children?.find((entry) => entry.value === value);
    if (child) return child.label;
  }
  return value;
};
