import { Account } from '@/components/account';

export default async function Activity({ searchParams }: { searchParams: Promise<{ acceso?: string }> }) {
  const { acceso } = await searchParams;
  return <Account accessState={acceso} />;
}
