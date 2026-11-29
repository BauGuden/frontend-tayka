import { DemoRoomRoute } from '@/components/demo/room';
import { products } from '@/lib/demo-market';

export function generateStaticParams() {
  return products.map((product) => ({ id: product.id }));
}

export default async function DemoCollectiveOrder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DemoRoomRoute id={id} />;
}
