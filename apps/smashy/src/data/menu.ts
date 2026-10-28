export type Category = 'burgers' | 'extras' | 'bebidas';

export interface Fact {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  detail: string;
  category: Category;
  time: string;
  facts: [Fact, Fact, Fact];
  nutrition: { calories: number; protein: string };
}

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'burgers', label: 'Burgers' },
  { id: 'extras', label: 'Papas y extras' },
  { id: 'bebidas', label: 'Bebidas' },
];

const burger = (bun: string, patty: string, spice: string): [Fact, Fact, Fact] => [
  { label: 'Pan', value: bun },
  { label: 'Carne', value: patty },
  { label: 'Picante', value: spice },
];

export const PRODUCTS: Product[] = [
  { id: 'clasica', name: 'La Clásica', price: 129, image: '/img/burgers/clasica.webp', detail: 'Doble carne smash, cheddar, lechuga, tomate, pepinillos y salsa smashy.', category: 'burgers', time: '8–10 min', facts: burger('Brioche', 'Res 2 × 90 g', 'Nada'), nutrition: { calories: 860, protein: '46 g' } },
  { id: 'doble-pecado', name: 'Doble Pecado', price: 169, image: '/img/burgers/doble-pecado.webp', detail: 'Doble carne, doble cheddar, cebolla caramelizada y pimiento asado.', category: 'burgers', time: '10–12 min', facts: burger('Ajonjolí negro', 'Res 2 × 90 g', 'Suave'), nutrition: { calories: 980, protein: '51 g' } },
  { id: 'la-acida', name: 'La Ácida', price: 139, image: '/img/burgers/la-acida.webp', detail: 'Medallón veggie de garbanzo, cheddar, tomate, lechuga y mostaza ácida.', category: 'burgers', time: '8–10 min', facts: burger('Brioche', 'Veggie', 'Medio'), nutrition: { calories: 640, protein: '22 g' } },
  { id: 'bbq-ranchera', name: 'BBQ Ranchera', price: 159, image: '/img/burgers/bbq-ranchera.webp', detail: 'Carne smash, champiñones, queso fundido, col morada y BBQ ahumada.', category: 'burgers', time: '10–12 min', facts: burger('Ajonjolí negro', 'Res 90 g', 'Suave'), nutrition: { calories: 890, protein: '38 g' } },
  { id: 'fuego-lento', name: 'Fuego Lento', price: 155, image: '/img/burgers/fuego-lento.webp', detail: 'Carne smash, tocino, cebolla morada, queso pepper jack y chipotle.', category: 'burgers', time: '10–12 min', facts: burger('Papa', 'Res 90 g', 'Picante'), nutrition: { calories: 910, protein: '41 g' } },
  { id: 'hongos-suizo', name: 'Hongos y Suizo', price: 159, image: '/img/burgers/hongos-suizo.webp', detail: 'Carne smash, queso suizo, champiñones salteados y cebolla encurtida.', category: 'burgers', time: '12–14 min', facts: burger('Ajonjolí', 'Res 90 g', 'Nada'), nutrition: { calories: 830, protein: '36 g' } },
  { id: 'papas-smash', name: 'Papas Smash', price: 59, image: '/img/extras/papas-smash.webp', detail: 'Papas a la francesa con sal de ajo y salsa smashy.', category: 'extras', time: '5 min', facts: [{ label: 'Porción', value: '200 g' }, { label: 'Salsa', value: 'Smashy' }, { label: 'Ideal', value: 'Compartir' }], nutrition: { calories: 420, protein: '5 g' } },
  { id: 'papas-rizadas', name: 'Papas Rizadas', price: 69, image: '/img/extras/papas-rizadas.webp', detail: 'Papas en espiral con sazón cajún y dip de chipotle.', category: 'extras', time: '6 min', facts: [{ label: 'Porción', value: '220 g' }, { label: 'Salsa', value: 'Chipotle' }, { label: 'Ideal', value: 'Antojo' }], nutrition: { calories: 480, protein: '6 g' } },
  { id: 'papas-queso', name: 'Papas con Queso', price: 89, image: '/img/extras/papas-queso.webp', detail: 'Papas bañadas en cheddar fundido con chorizo y cilantro.', category: 'extras', time: '7 min', facts: [{ label: 'Porción', value: '250 g' }, { label: 'Salsa', value: 'Cheddar' }, { label: 'Ideal', value: 'Compartir' }], nutrition: { calories: 690, protein: '21 g' } },
  { id: 'malteada-vainilla', name: 'Malteada de Vainilla', price: 79, image: '/img/bebidas/malteada-vainilla.webp', detail: 'Helado de vainilla, leche entera, crema batida y chispas.', category: 'bebidas', time: '3 min', facts: [{ label: 'Tamaño', value: '450 ml' }, { label: 'Base', value: 'Helado' }, { label: 'Extra', value: 'Crema' }], nutrition: { calories: 560, protein: '12 g' } },
  { id: 'limonada-menta', name: 'Limonada de Menta', price: 45, image: '/img/bebidas/limonada-menta.webp', detail: 'Limón recién exprimido, menta fresca y mucho hielo.', category: 'bebidas', time: '2 min', facts: [{ label: 'Tamaño', value: '500 ml' }, { label: 'Base', value: 'Limón' }, { label: 'Extra', value: 'Menta' }], nutrition: { calories: 140, protein: '0 g' } },
  { id: 'root-beer', name: 'Root Beer', price: 39, image: '/img/bebidas/root-beer.webp', detail: 'Root beer artesanal en botella de vidrio, bien fría.', category: 'bebidas', time: '1 min', facts: [{ label: 'Tamaño', value: '355 ml' }, { label: 'Base', value: 'Raíz' }, { label: 'Extra', value: 'Hielo' }], nutrition: { calories: 160, protein: '0 g' } },
];

export const STARS: { id: string; flavor: string; ink: string }[] = [
  { id: 'clasica', flavor: '#ffd750', ink: '#1b1b1b' },
  { id: 'doble-pecado', flavor: '#f91814', ink: '#fffaf2' },
  { id: 'la-acida', flavor: '#ef6f2e', ink: '#1b1b1b' },
  { id: 'bbq-ranchera', flavor: '#f5e3cd', ink: '#1b1b1b' },
];

export const byId = (id: string) => PRODUCTS.find((p) => p.id === id);
export const formatMXN = (n: number) => `$${n.toLocaleString('es-MX')}`;
