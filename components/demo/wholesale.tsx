'use client';

import Link from 'next/link';
import { useState } from 'react';
import { decimal } from '@/lib/commerce';
import { demoCatalog, findDemoProfile, roomStock, wholesaler, type DemoOrder, type DemoProduct, type DemoState } from '@/lib/demo-market';
import { ListingForm } from './listing-form';
import { LotMeter, productPrice } from './market';
import { setDemoProfile, useDemoState } from './store';

function LotDetail({ product, state }: { product: DemoProduct; state: DemoState }) {
  const stock = roomStock(product, state.orders);
  const orders = state.orders.filter(order => order.product === product.id);
  const buyers = Map.groupBy(orders, order => order.profile);

  return <section className="seller-card seller-lot" aria-label={`Compradores de ${product.title}`}>
    <header className="seller-lot-header">
      <div>
        <span className="showcase-kicker">{product.category} · {product.city}</span>
        <h2>{product.title}</h2>
      </div>
      <Link className="showcase-button subtle" href={`/demo/compras-colectivas/${product.id}`}>Ver compra colectiva publicada ↗</Link>
    </header>
    <div className="seller-progress">
      <div><strong>{stock.occupied} de {product.size} reservadas</strong><span>{stock.remaining ? `${stock.remaining} disponibles` : 'Lote completo'}</span></div>
      <LotMeter product={product} occupied={stock.occupied} />
    </div>
    <dl className="seller-lot-stats">
      <div><dt>Compradores</dt><dd>{stock.buyers}</dd></div>
      <div><dt>Precio por {product.unit}</dt><dd>{productPrice(product.price)}</dd></div>
      <div><dt>Importe reservado demo</dt><dd>{productPrice(decimal(product.price).times(stock.occupied).toFixed(2))}</dd></div>
    </dl>
    <h3>Compradores del lote</h3>
    {product.initialQuantities.length > 0 && <p className="showcase-muted">
      El lote incluye {product.initialQuantities.length} compradores de ejemplo con {product.initialQuantities.reduce((sum, amount) => sum + amount, 0)} unidades reservadas.
    </p>}
    {buyers.size ? <ul className="seller-buyers">{[...buyers].map(([id, purchases]) => {
      const buyer = findDemoProfile(state, id);
      const units = purchases.reduce((sum, order) => sum + order.amount, 0);
      const total = purchases.reduce((sum, order: DemoOrder) => sum.plus(order.total), decimal('0'));
      return <li key={id}>
        <span className="showcase-avatar" aria-hidden="true">{buyer?.initials ?? '—'}</span>
        <div><strong>{buyer?.name ?? 'Comprador de prueba'}</strong><small>{purchases.length} {purchases.length === 1 ? 'reserva' : 'reservas'}</small></div>
        <div><strong>{units} {units === 1 ? product.unit : product.plural}</strong><small>{productPrice(total.toFixed(2))} · Simulado</small></div>
      </li>;
    })}</ul> : <p className="showcase-note">Los compradores aparecerán aquí al confirmar una reserva demo.</p>}
  </section>;
}

export function ShowcaseWholesale() {
  const state = useDemoState();
  const [selectedId, setSelectedId] = useState('');
  const [creating, setCreating] = useState(false);
  const [published, setPublished] = useState(false);
  const active = state.profile === wholesaler.id;
  const listings = demoCatalog(state).filter(product => product.supplierId === wholesaler.id);
  const selected = listings.find(product => product.id === selectedId) ?? listings[0];
  const ownedIds = new Set(listings.map(product => product.id));
  const reserved = listings.reduce((sum, product) => sum + roomStock(product, state.orders).occupied, 0);
  const demoOrders = state.orders.filter(order => ownedIds.has(order.product)).length;

  return <section className="wrap showcase seller-page">
    <Link className="showcase-inline" href="/demo#mercado">← Volver al mercado</Link>
    <header className="seller-banner">
      <div>
        <span className="showcase-kicker">CUENTA MAYORISTA · DEMO</span>
        <h1>Panel mayorista</h1>
        <p>{active ? wholesaler.name : 'Publica lotes y sigue las reservas de tus compradores.'}</p>
      </div>
      {active && <button type="button" className="showcase-button" onClick={() => { setPublished(false); setCreating(true); }}>Publicar producto <span aria-hidden="true">＋</span></button>}
    </header>
    {!active ? <div className="seller-card seller-access">
      <span className="showcase-avatar" aria-hidden="true">{wholesaler.initials}</span>
      <div><h2>{wholesaler.name}</h2><p>Perfil mayorista de prueba. Sus publicaciones y reservas se guardan en este navegador.</p></div>
      <button type="button" className="showcase-button primary" onClick={() => void setDemoProfile(wholesaler.id)}>Entrar como mayorista →</button>
    </div> : <>
      <dl className="seller-overview">
        <div><dt>Productos publicados</dt><dd>{listings.length}</dd></div>
        <div><dt>Unidades reservadas</dt><dd>{reserved}</dd></div>
        <div><dt>Reservas nuevas de la demo</dt><dd>{demoOrders}</dd></div>
      </dl>
      {published && <p className="seller-notice" role="status">Producto publicado. Su compra colectiva ya aparece en el mercado demo.</p>}
      <div className="seller-columns">
        <section className="seller-card seller-list">
          <h2>Mis lotes</h2>
          <ul>{listings.map(product => {
            const { remaining } = roomStock(product, state.orders);
            return <li key={product.id}>
              <button type="button" aria-pressed={selected?.id === product.id} onClick={() => setSelectedId(product.id)}>
                <strong>{product.title}</strong>
                <small>{remaining ? `${remaining} disponibles de ${product.size}` : 'Lote completo'}</small>
              </button>
            </li>;
          })}</ul>
        </section>
        {selected && <LotDetail product={selected} state={state} />}
      </div>
    </>}
    {active && creating && <ListingForm close={() => setCreating(false)} onPublished={id => {
      setSelectedId(id);
      setCreating(false);
      setPublished(true);
    }} />}
  </section>;
}
