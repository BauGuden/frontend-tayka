import Image from 'next/image';
import Link from 'next/link';
import { Categories, Highlights } from '@/components/catalog';

export default function Home() {
  return <>
    <div className="wrap store-home">
      <Categories />
      <section className="campaign" aria-labelledby="campaign-title">
        <div className="campaign-copy">
          <h1 id="campaign-title">Juntos compramos<br /><em>mejor.</em></h1>
          <p>Comparte un lote y accede al precio mayorista.</p>
          <div className="campaign-actions"><Link className="button campaign-cta" href="#compras-colectivas">Ver compras colectivas</Link></div>
        </div>
        <div className="campaign-art" aria-hidden="true">
          <Image className="campaign-bull" src="/brand/tayka-toro.webp" alt="" width={730} height={730} sizes="(max-width: 560px) 110px, 300px" />
          <Image className="campaign-bear" src="/brand/tayka-oso.webp" alt="" width={730} height={730} sizes="(max-width: 560px) 110px, 300px" />
        </div>
      </section>
    </div>
    <Highlights />
    <section id="como-funciona" className="market-how"><div className="wrap section">
      <h2>Así funciona la compra colectiva</h2>
      <div className="grid">
        <article className="card"><h3>Encuentra una oferta</h3><p>Compara el precio mayorista y el ahorro por unidad.</p></article>
        <article className="card"><h3>Elige tu parte</h3><p>Indica cuántas unidades quieres y elige una opción de entrega o retiro.</p></article>
        <article className="card"><h3>Alcanza el mínimo</h3><p>El grupo reúne la cantidad y los compradores que pide la oferta.</p></article>
      </div>
    </div></section>
  </>;
}
