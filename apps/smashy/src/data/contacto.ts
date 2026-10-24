export const WHATSAPP = '526601300157';
export const LEAD_MESSAGE = 'Hola, vi la demo de smashy y quiero una web así para mi restaurante.';

export const waLink = (phone = WHATSAPP, text = LEAD_MESSAGE) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
