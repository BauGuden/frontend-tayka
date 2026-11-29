import { Room } from '@/components/room';

export default async function CollectiveOrder({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ acceso?: string }> }) {
  const [{ id }, { acceso }] = await Promise.all([params, searchParams]);
  return <Room id={encodeURIComponent(id)} accessState={acceso} />;
}
