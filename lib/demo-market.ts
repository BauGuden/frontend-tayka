import { decimal } from './commerce';

export const profiles = [
  { id: 'ana', name: 'Ana Flores', initials: 'AF' },
  { id: 'diego', name: 'Diego Rojas', initials: 'DR' },
  { id: 'luz', name: 'Luz Mamani', initials: 'LM' },
] as const;

export type ProfileId = string;

export const wholesaler = { id: 'distribuidora-norte', name: 'Distribuidora Norte', initials: 'DN' } as const;
export const demoCategories = ['Hogar', 'Despensa', 'Bebidas', 'Limpieza', 'Otros'] as const;

export type DemoProduct = {
  id: string;
  title: string;
  category: (typeof demoCategories)[number];
  image: string | null;
  backdrop: string;
  supplier: string;
  supplierId?: ProfileId;
  city: string;
  unit: string;
  plural: string;
  size: number;
  price: string;
  retail: string;
  initialQuantities: readonly number[];
  description: string;
};

export type DemoAccount = {
  id: ProfileId;
  name: string;
  initials: string;
  email: string;
  salt: string;
  passwordHash: string;
};

export const products: readonly DemoProduct[] = [
  {
    id: 'papel-higienico', title: 'Papel higiénico doble hoja', category: 'Hogar', image: '/demo/papel.webp',
    backdrop: '#c8d5b9', supplier: wholesaler.name, supplierId: wholesaler.id, city: 'La Paz',
    unit: 'rollo', plural: 'rollos', size: 16, price: '3', retail: '4.5',
    initialQuantities: [4, 4, 2, 2],
    description: 'Rollos de doble hoja para abastecer tu casa o negocio. El proveedor ofrece una caja de 16 y la comunidad reparte los rollos entre quienes participan.',
  },
  {
    id: 'arroz-grano-largo', title: 'Arroz de grano largo', category: 'Despensa', image: '/demo/arroz.webp',
    backdrop: '#e1c48d', supplier: 'Molino del Valle', city: 'Cochabamba',
    unit: 'bolsa de 1 kg', plural: 'bolsas de 1 kg', size: 24, price: '8', retail: '11',
    initialQuantities: [4, 3, 3, 2, 2, 2],
    description: 'Arroz de grano largo en bolsas de 1 kg. Cada bolsa reservada acerca a la comunidad al lote de 24 kg.',
  },
  {
    id: 'cafe-yungas', title: 'Café de los Yungas', category: 'Bebidas', image: '/demo/cafe.webp',
    backdrop: '#ddbcac', supplier: 'Cosecha de Altura', city: 'La Paz',
    unit: 'bolsa de 250 g', plural: 'bolsas de 250 g', size: 20, price: '24', retail: '32',
    initialQuantities: [3, 3, 2],
    description: 'Café boliviano tostado en bolsas de 250 g. Comparte el pedido de 20 bolsas a precio de distribuidor.',
  },
  {
    id: 'jabon-ropa', title: 'Jabón en barra para ropa', category: 'Limpieza', image: '/demo/jabon.webp',
    backdrop: '#d8cee1', supplier: wholesaler.name, supplierId: wholesaler.id, city: 'Santa Cruz',
    unit: 'barra', plural: 'barras', size: 24, price: '4', retail: '5.5',
    initialQuantities: [6, 5, 4, 3],
    description: 'Barras de jabón para lavado de ropa. El lote de 24 barras se reparte entre hogares y negocios del grupo.',
  },
] as const;

export type DemoPayment = {
  wallet: string;
  signature: string;
  method: 'demo' | 'wallet';
  sol: string;
};

export type DemoOrder = DemoPayment & {
  id: string;
  profile: ProfileId;
  product: DemoProduct['id'];
  amount: number;
  total: string;
  date: string;
};

export type DemoState = {
  profile: ProfileId | null;
  orders: DemoOrder[];
  accounts: DemoAccount[];
  listedProducts: DemoProduct[];
};

export const initialState: DemoState = { profile: null, orders: [], accounts: [], listedProducts: [] };

export function findDemoProfile(state: DemoState, id: ProfileId | null) {
  if (id === wholesaler.id) return wholesaler;
  return profiles.find(profile => profile.id === id) ?? state.accounts.find(account => account.id === id);
}

export function demoCatalog(state: DemoState) {
  return [...state.listedProducts, ...products];
}

export function addDemoListing(state: DemoState, draft: {
  id: string; title: string; category: string; city: string; unit: string; plural: string;
  size: number; price: string; retail: string; description: string; image: string | null;
}): DemoState {
  if (state.profile !== wholesaler.id) throw new Error('Entra con la cuenta mayorista para publicar.');
  const category = demoCategories.find(item => item === draft.category);
  const { id, size, image } = draft;
  const { title, city, unit, plural, description, price, retail } = Object.fromEntries(
    (['title', 'city', 'unit', 'plural', 'description', 'price', 'retail'] as const).map(key => [key, draft[key].trim()]),
  );
  if (!category || title.length < 3 || title.length > 80 || !city || city.length > 60 ||
    !unit || unit.length > 32 || !plural || plural.length > 36 || !description || description.length > 500) {
    throw new Error('Completa los datos del producto y de su presentación.');
  }
  if (!Number.isInteger(size) || size < 2 || size > 999) throw new Error('El lote debe tener entre 2 y 999 unidades.');
  const validPrice = /^\d{1,6}(?:[.,]\d{1,2})?$/;
  const wholesalePrice = price.replace(',', '.');
  const retailPrice = retail.replace(',', '.');
  if (!validPrice.test(price) || !validPrice.test(retail) || !decimal(wholesalePrice).gt(0) ||
    !decimal(retailPrice).gt(wholesalePrice)) {
    throw new Error('El precio mayorista debe ser positivo y menor al precio minorista. Usa hasta dos decimales.');
  }
  if (image && (!image.startsWith('data:image/webp;base64,') || image.length > 220_000)) {
    throw new Error('La foto es demasiado grande o no se pudo preparar.');
  }
  if (state.listedProducts.some(product => product.id === id)) return state;
  return {
    ...state,
    listedProducts: [{
      id, title, category, city, unit, plural, size, description, image, backdrop: '#e0e8d3',
      supplier: wholesaler.name, supplierId: wholesaler.id,
      price: decimal(wholesalePrice).toFixed(2), retail: decimal(retailPrice).toFixed(2), initialQuantities: [],
    }, ...state.listedProducts],
  };
}

export function roomStock(product: DemoProduct, orders: DemoOrder[]) {
  const reservations = orders.filter(order => order.product === product.id);
  const seeded = product.initialQuantities.reduce<number>((sum, count) => sum + count, 0);
  const occupied = reservations.reduce((sum, order) => sum + order.amount, seeded);
  return {
    occupied,
    remaining: Math.max(0, product.size - occupied),
    buyers: product.initialQuantities.length + new Set(reservations.map(order => order.profile)).size,
  };
}

export function addDemoOrder(state: DemoState, order: DemoOrder): DemoState {
  if (state.orders.some(existing => existing.id === order.id)) return state;
  if (state.profile !== order.profile) throw new Error('La cuenta cambió. Vuelve a entrar y revisa tu pedido.');
  if (order.profile === wholesaler.id) throw new Error('Usa un perfil comprador para participar en la compra colectiva.');
  const product = demoCatalog(state).find(item => item.id === order.product);
  if (!product || !Number.isSafeInteger(order.amount) || order.amount < 1 || order.amount > roomStock(product, state.orders).remaining) {
    throw new Error('El cupo cambió. Vuelve a la compra colectiva y ajusta la cantidad.');
  }
  return { ...state, orders: [order, ...state.orders] };
}
