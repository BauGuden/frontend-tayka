import { Market } from '@/components/catalog';

export default async function MarketPage({ searchParams }: { searchParams: Promise<{ nombre?: string | string[]; categoriaId?: string | string[] }> }) {
  const { nombre, categoriaId } = await searchParams;
  const name = typeof nombre === 'string' ? nombre.trim().slice(0, 220) : '';
  const category = typeof categoriaId === 'string' && /^[0-9a-f-]{36}$/i.test(categoriaId) ? categoriaId : '';
  return <Market key={`${name}:${category}`} name={name} category={category} />;
}
