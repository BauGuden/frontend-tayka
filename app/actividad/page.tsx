import Link from 'next/link';

export default function Activity() {
  return <section className="wrap section">
    <h1>Mi actividad</h1>
    <p>Los compromisos y las transacciones estarán disponibles cuando TAYKA habilite las sesiones por wallet.</p>
    <Link className="button" href="/mercado">Explorar mercado</Link>
  </section>;
}
