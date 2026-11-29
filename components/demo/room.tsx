'use client';

import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { decimal, savings } from '@/lib/commerce';
import { demoCatalog, findDemoProfile, roomStock, wholesaler, type DemoProduct, type ProfileId } from '@/lib/demo-market';
import { LotMeter, ProductPhoto, productPrice } from './market';
import { ProfilePicker } from './session';
import { useDemoState } from './store';
import { Checkout } from './checkout';

const subscribeHydration = () => () => {};

export function DemoRoomRoute({ id }: { id: string }) {
  const state = useDemoState();
  const hydrated = useSyncExternalStore(subscribeHydration, () => true, () => false);
  const product = demoCatalog(state).find(item => item.id === id);
  if (product) return <ShowcaseRoom product={product} key={id} />;
  return <section className="wrap showcase showcase-room">
    {hydrated ? <><h1>Compra colectiva no disponible</h1><p>Las publicaciones de prueba se guardan en el navegador donde se crearon.</p>
      <Link className="showcase-inline" href="/demo#mercado">← Volver al mercado</Link></> :
      <p role="status">Cargando compra colectiva…</p>}
  </section>;
}

function ShowcaseRoom({ product }: { product: DemoProduct }) {
  const state = useDemoState();
  const { profile, orders } = state;
  const stock = roomStock(product, orders);
  const related = orders.filter(order => order.product === product.id);
  const [wanted, setWanted] = useState(1);
  const [login, setLogin] = useState(false);
  const [checkout, setCheckout] = useState<{ profile: ProfileId; amount: number }>();
  const amount = Math.min(wanted, stock.remaining);
  const discount = savings(product.price, product.retail)?.percent.toFixed(0);

  function start(active: ProfileId | null) {
    if (!amount) return;
    if (active) setCheckout({ profile: active, amount });
    else setLogin(true);
  }

  return <div className="wrap showcase showcase-room">
    <Link className="showcase-inline" href="/demo#mercado">← Volver al mercado</Link>
    <div className="showcase-room-layout">
      <div className="showcase-room-main">
        <ProductPhoto product={product} priority />
        <span className="showcase-kicker">{product.category} · {product.city}</span>
        <h1>{product.title}</h1>
      </div>
      <section className="showcase-room-panel" aria-label="Disponibilidad y reserva">
        <div className="showcase-room-status"><span><span className="showcase-dot" /> {stock.remaining ? 'Compra colectiva abierta' : 'Lote completo'}</span>
          <span>{stock.buyers} compradores</span></div>
        <h2>{stock.remaining ? `${stock.remaining === 1 ? 'Queda' : 'Quedan'} ${stock.remaining} ${stock.remaining === 1 ? product.unit : product.plural}` : 'Se reservó todo el lote'}</h2>
        <LotMeter product={product} occupied={stock.occupied} />
        <p className="showcase-muted">{stock.occupied} de {product.size} {product.plural} reservados</p>
        <div className="showcase-price">
          <strong>{productPrice(product.price)}</strong><del>{productPrice(product.retail)}</del>
          <span>/ {product.unit}</span><span className="showcase-savings">Ahorra {discount} %</span>
        </div>
        {stock.remaining > 0 && profile === wholesaler.id && <p className="showcase-muted">Cambia a un perfil comprador para reservar unidades.</p>}
        {stock.remaining > 0 && profile !== wholesaler.id && <>
          <div className="showcase-quantity">
            <strong>Cantidad</strong>
            <div className="showcase-stepper">
              <button type="button" aria-label="Quitar una unidad" disabled={amount === 1} onClick={() => setWanted(amount - 1)}>−</button>
              <input type="number" min={1} max={stock.remaining} step={1} inputMode="numeric" aria-label="Cantidad elegida" value={amount}
                onChange={event => setWanted(Math.min(stock.remaining, Math.max(1, Math.floor(Number(event.target.value) || 1))))} />
              <button type="button" aria-label="Añadir una unidad" disabled={amount === stock.remaining} onClick={() => setWanted(amount + 1)}>+</button>
            </div>
          </div>
          <div className="showcase-quantity"><span>Total de prueba</span><strong>{productPrice(decimal(product.price).times(amount).toFixed(2))}</strong></div>
          <button type="button" className="showcase-button primary full" onClick={() => start(profile)}>Reservar y probar pago <span aria-hidden="true">→</span></button>
          <p className="showcase-room-footnote"><span className="showcase-dot" /> Pasarela Solana Devnet · Sin cobros reales</p>
        </>}
        {!stock.remaining && <Link href="/demo#mercado" className="showcase-button subtle full">Explorar otras compras colectivas</Link>}
      </section>
      <div className="showcase-room-details">
        <p>{product.description}</p>
        <p className="showcase-muted">Proveedor · {product.supplier}</p>
      </div>
    </div>
    <section className="showcase-room-activity">
      <h2>Actividad del grupo</h2>
      {product.initialQuantities.length > 0 && <p className="showcase-muted">{product.initialQuantities.length} compradores de ejemplo iniciaron este lote.</p>}
      {!product.initialQuantities.length && !related.length && <p className="showcase-muted">Aún no hay reservas en este lote.</p>}
      {related.length > 0 && <ul>{related.slice(0, 6).map(order => <li key={order.id}>
        <span>{findDemoProfile(state, order.profile)?.name ?? 'Un comprador'} reservó {order.amount} {order.amount === 1 ? product.unit : product.plural}</span>
        <small>Reserva demo</small>
      </li>)}</ul>}
    </section>
    {login && <ProfilePicker close={() => setLogin(false)} onSelected={start} />}
    {checkout && <Checkout product={product} amount={checkout.amount} profile={checkout.profile}
      close={() => setCheckout(undefined)} />}
  </div>;
}
