import Link from 'next/link';
import { Highlights } from '@/components/catalog';
import { DevnetCheck } from '@/components/wallet';

export default function Home() {
  return <>
    <section className="hero">
      <div className="wrap hero-inner">
        <div className="hero-copy"><span className="eyebrow">Compras colectivas mayoristas</span>
          <h1>Juntos llegamos al <em>precio mayorista.</em></h1>
          <p>Elige tu parte de un lote. Cuando la comunidad alcanza el mínimo, todos acceden al precio mayorista.</p>
          <Link className="button" href="/mercado">Explorar mercado <span aria-hidden="true">↗</span></Link>
          <a className="hero-link" href="#como-funciona">Cómo funciona</a>
        </div>
        <div className="hero-art" role="img" aria-label="Cajas de productos frescos en un mercado andino"><span aria-hidden="true">✳</span></div>
      </div>
    </section>
    <Highlights />
    <section id="como-funciona" className="how"><div className="wrap section">
      <h2>Un lote, entre todos</h2>
      <ol className="grid steps">
        <li><h3>Elige una oferta</h3><p>Compara el precio colectivo y el ahorro por unidad.</p></li>
        <li><h3>Encuentra tu sala</h3><p>Revisa cuánto falta y elige la cantidad que necesitas.</p></li>
        <li><h3>Prueba la firma</h3><p>Conecta tu wallet y autoriza un mensaje demo en Solana Devnet.</p></li>
      </ol>
    </div></section>
    <section className="wrap section"><span className="eyebrow">Solana Devnet</span><h2>Prueba la conexión</h2>
      <p>Consulta la red de pruebas de Solana sin conectar una wallet.</p><DevnetCheck />
    </section>
  </>;
}
