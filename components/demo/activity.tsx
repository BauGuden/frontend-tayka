'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { decimal } from '@/lib/commerce';
import { demoCatalog, findDemoProfile, type DemoOrder, type DemoProduct } from '@/lib/demo-market';
import { DemoDialog } from './dialog';
import { productPrice } from './market';
import { ProfilePicker } from './session';
import { SignatureProof } from './signature';
import { useDemoState } from './store';

const filters = [
  { value: 'all', label: 'Todos' },
  { value: 'demo', label: 'Wallet de prueba' },
  { value: 'wallet', label: 'Wallet conectada' },
] as const;

const orderDate = new Intl.DateTimeFormat('es-BO', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/La_Paz',
});

function OrderDetail({ order, product, close }: { order: DemoOrder; product: DemoProduct; close: () => void }) {
  return <DemoDialog title="Detalle del pedido" close={close} className="order-dialog">
    <span className="showcase-kicker">PEDIDO DEMO · {order.id.slice(0, 8).toUpperCase()}</span>
    <h2>{product.title}</h2>
    <p className="showcase-muted"><time dateTime={order.date}>{orderDate.format(new Date(order.date))}</time></p>
    <dl className="order-receipt">
      <div><dt>Cantidad</dt><dd>{order.amount} {order.amount === 1 ? product.unit : product.plural}</dd></div>
      <div><dt>Total simulado</dt><dd>{productPrice(order.total)}</dd></div>
      <div><dt>Equivalente de prueba</dt><dd>{order.sol} SOL</dd></div>
    </dl>
    <SignatureProof key={order.id} payment={order} />
    <Link href={`/demo/compras-colectivas/${order.product}`} className="showcase-inline" onClick={close}>Ver compra colectiva →</Link>
  </DemoDialog>;
}

export function ShowcaseActivity() {
  const state = useDemoState();
  const [login, setLogin] = useState(false);
  const [filter, setFilter] = useState<(typeof filters)[number]['value']>('all');
  const [selectedId, setSelectedId] = useState<string>();
  const account = findDemoProfile(state, state.profile);
  const mine = state.orders.filter(order => order.profile === state.profile);
  const visible = mine.filter(order => filter === 'all' || order.method === filter);
  const products = demoCatalog(state);
  const selected = mine.find(order => order.id === selectedId);
  const product = products.find(product => product.id === selected?.product);
  const total = mine.reduce((sum, order) => sum.plus(order.total), decimal('0'));
  const units = mine.reduce((sum, order) => sum + order.amount, 0);

  return <section className="wrap showcase orders-page">
    <Link className="showcase-inline" href="/demo#mercado">← Volver al mercado</Link>
    <header className="orders-header">
      <div>
        <span className="showcase-kicker">COMPRAS COLECTIVAS</span>
        <h1>Mis pedidos</h1>
        <p>{account ? `Reservas de ${account.name}` : 'Consulta tus reservas y sus firmas de Solana.'}</p>
      </div>
      {account && <dl className="orders-stats">
        <div><dt>Reservas</dt><dd>{mine.length}</dd></div>
        <div><dt>Unidades</dt><dd>{units}</dd></div>
        <div><dt>Total simulado</dt><dd>{productPrice(total.toFixed(2))}</dd></div>
      </dl>}
    </header>
    {!account ? <div className="orders-empty">
      <h2>Accede a tus pedidos</h2>
      <p>Elige un perfil de prueba para ver sus reservas. También puedes entrar con tu cuenta de demostración.</p>
      <button className="showcase-button primary" type="button" onClick={() => setLogin(true)}>Acceder a mi cuenta →</button>
    </div> : mine.length ? <>
      <div className="orders-toolbar">
        <h2>Historial de reservas</h2>
        <div className="showcase-tabs" role="group" aria-label="Tipo de firma">{filters.map(item =>
          <button type="button" key={item.value} aria-pressed={filter === item.value} onClick={() => setFilter(item.value)}>{item.label}</button>
        )}</div>
      </div>
      {visible.length ? <ul className="showcase-orders">{visible.map(order => {
        const item = products.find(candidate => candidate.id === order.product);
        if (!item) return null;
        return <li key={order.id}>
          {item.image ? <Image className="order-thumbnail" src={item.image} alt="" width={80} height={64} /> :
            <span className="order-thumbnail product-thumbnail-empty" aria-hidden="true">▦</span>}
          <div className="order-item-copy">
            <p className="order-reference">{order.id.slice(0, 8).toUpperCase()} · <time dateTime={order.date}>{orderDate.format(new Date(order.date))}</time></p>
            <Link href={`/demo/compras-colectivas/${item.id}`}>{item.title}</Link>
            <p>{order.amount} {order.amount === 1 ? item.unit : item.plural} · {productPrice(order.total)} · {order.sol} SOL demo</p>
          </div>
          <div className="order-item-actions">
            <span className="signature-network">{order.method === 'wallet' ? 'Wallet conectada' : 'Wallet de prueba'}</span>
            <button className="showcase-button subtle" type="button" aria-haspopup="dialog" onClick={() => setSelectedId(order.id)}>Ver firma <span aria-hidden="true">↗</span></button>
          </div>
        </li>;
      })}</ul> : <p className="showcase-note" role="status">Aún no hay pedidos con este tipo de firma.</p>}
    </> : <div className="orders-empty">
      <h2>Tu primer lote te espera</h2>
      <p>Este perfil todavía no tiene reservas.</p>
      <Link href="/demo#mercado" className="showcase-button primary">Explorar compras colectivas →</Link>
    </div>}
    {login && <ProfilePicker close={() => setLogin(false)} />}
    {selected && product && <OrderDetail order={selected} product={product} close={() => setSelectedId(undefined)} />}
  </section>;
}
