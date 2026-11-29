import { StoreAccount } from '@/components/store-account';

export default async function Store({ searchParams }: { searchParams: Promise<{ acceso?: string }> }) {
  const { acceso } = await searchParams;
  return <StoreAccount accessState={acceso} />;
}
