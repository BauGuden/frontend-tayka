import { ProductDetail } from '@/components/catalog';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ProductDetail id={encodeURIComponent((await params).id)} />;
}
