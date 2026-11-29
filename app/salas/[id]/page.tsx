import { redirect } from 'next/navigation';
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ acceso?: string }> }) {
  const [{ id }, { acceso }] = await Promise.all([params, searchParams]);
  redirect(`/compras-colectivas/${encodeURIComponent(id)}${acceso ? `?${new URLSearchParams({ acceso })}` : ''}`);
}
