/** Settings rows of the glass-switch demo. */
export const ROWS = [
  {
    name: 'wifi',
    label: 'Wi-Fi',
    on: 'Conectado a Casa-5G',
    off: 'Desactivado',
    checked: true,
    path: 'M2.5 9a14 14 0 0119 0M5.5 12.4a9.5 9.5 0 0113 0M8.7 15.7a5 5 0 016.6 0M12 19.3h.01',
  },
  {
    name: 'bluetooth',
    label: 'Bluetooth',
    on: '2 dispositivos cerca',
    off: 'Desactivado',
    checked: false,
    path: 'M7 7.5l10 9-5 4.5V3l5 4.5-10 9',
  },
  {
    name: 'dark',
    label: 'Modo oscuro',
    on: 'Esta tarjeta, de noche',
    off: 'Esta tarjeta, de día',
    checked: true,
    theme: true,
    path: 'M20.2 14.6A8.6 8.6 0 019.4 3.8a8.6 8.6 0 1010.8 10.8z',
  },
  {
    name: 'airplane',
    label: 'Modo avión',
    on: 'Gestionado por tu organización',
    off: 'Gestionado por tu organización',
    checked: false,
    disabled: true,
    path: 'M21 15.5v-2l-8-5V3.8a1.5 1.5 0 00-3 0v4.7l-8 5v2l8-2.5v5l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-5z',
  },
] as const;
