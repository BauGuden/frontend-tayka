import { OfferDetail } from '@/components/catalog';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <OfferDetail id={encodeURIComponent((await params).id)} />;
}
