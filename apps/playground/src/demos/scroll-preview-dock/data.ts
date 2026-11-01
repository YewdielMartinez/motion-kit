export const chapters = [
  { key: 'idea', label: 'La idea', description: 'Un espacio para empezar.', text: 'Dale forma a lo que imaginas. Reúne tus referencias y encuentra el hilo que las conecta.' },
  { key: 'shape', label: 'La forma', description: 'Lo esencial, bien resuelto.', text: 'Menos ruido, más intención. Cada pieza tiene un lugar y cada detalle ayuda a avanzar.' },
  { key: 'motion', label: 'El ritmo', description: 'Pequeños gestos que acompañan.', text: 'Una respuesta al tocar. Un cambio de lugar que puedes seguir. El movimiento también explica.' },
];
/** Tiny local editorial thumbnails. No external image requests. */
export const cover = (index: number) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="200" viewBox="0 0 240 200"><rect width="240" height="200" rx="24" fill="#deded9"/><g fill="#666760">${index === 0 ? '<rect x="48" y="42" width="104" height="112" rx="26"/><rect x="116" y="75" width="76" height="76" rx="22" fill="#a6a79f"/>' : index === 1 ? '<circle cx="88" cy="100" r="52"/><rect x="120" y="48" width="68" height="104" rx="34" fill="#a6a79f"/>' : '<rect x="40" y="90" width="44" height="60" rx="22"/><rect x="98" y="62" width="44" height="88" rx="22" fill="#8b8c84"/><rect x="156" y="34" width="44" height="116" rx="22" fill="#a6a79f"/>'}</g></svg>`)}`;
