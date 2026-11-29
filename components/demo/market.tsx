'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { money, savings } from '@/lib/commerce';
import { demoCatalog, demoCategories, products, roomStock, type DemoProduct } from '@/lib/demo-market';
import { useDemoState } from './store';

export const productPrice = (value: string) => money(value, 'BOB');
const sections = ['Todo', ...demoCategories];

export function LotMeter({ product, occupied }: { product: DemoProduct; occupied: number }) {
  return <div className="lot-meter" role="progressbar" aria-label="Unidades reservadas" aria-valuemin={0}
    aria-valuemax={product.size} aria-valuenow={occupied}>
    {product.size > 32 ? <span className="lot-proportional" style={{ width: `${occupied / product.size * 100}%` }} /> : Array.from({ length: product.size }, (_, index) => <span key={index} className={index < occupied ? 'lot-filled' : ''} />)}
  </div>;
}

export function ProductPhoto({ product, priority = false }: { product: DemoProduct; priority?: boolean }) {
  return <div className="showcase-photo" style={{ backgroundColor: product.backdrop }}>
    {product.image ? <Image src={product.image} alt={product.title} fill preload={priority} sizes="(max-width: 640px) 90vw, (max-width: 980px) 45vw, 36vw" /> :
      <div className="product-photo-empty" aria-hidden="true"><span>▦</span>{product.category}</div>}
  </div>;
}

function ProductCard({ product }: { product: DemoProduct }) {
  const { orders } = useDemoState();
  const { occupied, remaining, buyers } = roomStock(product, orders);
  const discount = savings(product.price, product.retail)?.percent.toFixed(0);
  return <article className="showcase-product">
    <Link className="showcase-product-cover" href={`/demo/compras-colectivas/${product.id}`} tabIndex={-1} aria-hidden="true">
      <ProductPhoto product={product} />
      <span className="showcase-discount">−{discount} %</span>
    </Link>
    <div className="showcase-product-body">
      <span className="showcase-kicker">{product.category} · {product.city}</span>
      <h3>{product.title}</h3>
      <div className="showcase-price"><strong>{productPrice(product.price)}</strong><del>{productPrice(product.retail)}</del><span>/ {product.unit}</span></div>
      <div className="showcase-lot-info"><strong>{remaining ? `${remaining === 1 ? 'Queda' : 'Quedan'} ${remaining}` : 'Lote completo'}</strong><span>{occupied}/{product.size} reservados</span></div>
      <LotMeter product={product} occupied={occupied} />
      <div className="showcase-product-foot">
        <span>{buyers} {buyers === 1 ? 'comprador' : 'compradores'}</span>
        <Link href={`/demo/compras-colectivas/${product.id}`} aria-label={`Ver compra colectiva de ${product.title}`}>Ver compra colectiva <span aria-hidden="true">↗</span></Link>
      </div>
    </div>
  </article>;
}

export function ShowcaseMarket() {
  const [category, setCategory] = useState('Todo');
  const [search, setSearch] = useState('');
  const state = useDemoState();
  const { orders } = state;
  const featured = products[0];
  const { remaining, occupied } = roomStock(featured, orders);
  const filter = search.trim().toLocaleLowerCase('es');
  const matches = demoCatalog(state).filter(product => (category === 'Todo' || category === product.category) &&
    `${product.title} ${product.city}`.toLocaleLowerCase('es').includes(filter));

  return <div className="showcase">
    <section className="wrap showcase-hero" aria-labelledby="showcase-title">
      <div className="showcase-hero-content">
        <span className="showcase-kicker"><span className="showcase-dot" /> MAYORISTAS EN COMUNIDAD</span>
        <h1 id="showcase-title">Compra en grupo.<br /> <em>Paga menos.</em></h1>
        <p>Comparte un lote mayorista, elige solo la cantidad que necesitas y prueba el pago con Solana.</p>
        <div className="showcase-hero-actions">
          <a className="showcase-button primary" href="#mercado">Explorar el mercado <span aria-hidden="true">↓</span></a>
          <a className="showcase-inline" href="#como-funciona">Cómo funciona</a>
        </div>
      </div>
      <div className="showcase-hero-visual">
        <ProductPhoto product={featured} priority />
        <span className="showcase-hero-tag">LOTE DE {featured.size} ROLLOS</span>
        <Link className="showcase-feature" href={`/demo/compras-colectivas/${featured.id}`}>
          <div><strong>{remaining ? `${remaining === 1 ? 'Queda' : 'Quedan'} ${remaining} ${remaining === 1 ? featured.unit : featured.plural}` : 'Lote completo'}</strong>
            <small>{productPrice(featured.price)} por rollo · Ahorra {savings(featured.price, featured.retail)?.percent.toFixed(0)} %</small>
            <LotMeter product={featured} occupied={occupied} />
          </div><span aria-hidden="true">↗</span>
        </Link>
      </div>
    </section>
    <section className="wrap showcase-market" id="mercado" aria-labelledby="market-title">
      <div className="showcase-section-head">
        <div><span className="showcase-kicker">CATÁLOGO MAYORISTA</span>
          <h2 id="market-title">Compras colectivas del mercado</h2></div>
        <label className="showcase-search"><span aria-hidden="true">⌕</span><input type="search" value={search} placeholder="Buscar un producto" aria-label="Buscar un producto" onChange={event => setSearch(event.target.value)} /></label>
      </div>
      <div className="showcase-tabs" aria-label="Categorías">{sections.map(item =>
        <button type="button" key={item} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>
      )}</div>
      {matches.length ? <div className="showcase-grid">{matches.map(product => <ProductCard key={product.id} product={product} />)}</div> :
        <p className="showcase-note" role="status">No encontramos productos. Prueba otra categoría o búsqueda.</p>}
    </section>
    <section className="wrap showcase-how" id="como-funciona">
      <h2>Un lote, entre todos</h2>
      <div className="showcase-how-grid">
        <article><b>01</b><h3>Elige una compra colectiva</h3><p>Compara el precio y revisa cuántas unidades quedan.</p></article>
        <article><b>02</b><h3>Reserva tu parte</h3><p>Compra las unidades que necesitas. Cada reserva ocupa parte del lote.</p></article>
        <article><b>03</b><h3>Prueba el pago</h3><p>Usa una wallet de prueba o conecta la tuya en Devnet para firmar un mensaje.</p></article>
      </div>
    </section>
  </div>;
}
