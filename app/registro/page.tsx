import Link from 'next/link';
import { GoogleAccess } from '@/components/account';

export default function Register() {
  return <section className="wrap section">
    <h1>Crea tu cuenta</h1>
    <div className="store-registration">
      <article className="card"><h2>Comprador</h2><p>Explora productos, participa en compras colectivas y consulta tus pedidos.</p><GoogleAccess /></article>
      <article className="card"><h2>Tienda</h2><p>Registra tu comercio y publica productos con fotos y precios mayoristas.</p><GoogleAccess next="/tienda" /></article>
    </div>
    <Link href="/actividad" className="text-link">Ya tengo una cuenta</Link>
  </section>;
}
