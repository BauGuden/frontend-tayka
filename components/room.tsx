'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { GrupoCompra, Oferta, ProgresoGrupo, Variante } from '@/lib/dto';
import { decimal, progress, quantity } from '@/lib/commerce';
import { LoadState, useApi } from './data';
import { Meter, Price } from './catalog';
import { Reservation } from './reservation';
import { AccessNotice } from './account';

function countdown(milliseconds: number) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const days = Math.floor(seconds / 86400);
  return `${days ? days + ' d ' : ''}${Math.floor(seconds / 3600) % 24} h ${Math.floor(seconds / 60) % 60} min ${seconds % 60} s`;
}

export function Room({ id, accessState }: { id: string; accessState?: string }) {
  const group = useApi<GrupoCompra>(`commerce/grupos/${id}`, {}, true, true);
  const snapshot = useApi<ProgresoGrupo>(`commerce/grupos/${id}/progreso`, {}, Boolean(group.data), true);
  const offer = useApi<Oferta>(`commerce/ofertas/${group.data?.ofertaId}`, {}, Boolean(group.data));
  const variant = useApi<Variante>(`catalog/variantes/${offer.data?.varianteId}`, {}, Boolean(offer.data));
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const initial = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => { clearInterval(timer); clearTimeout(initial); };
  }, []);

  const room = group.data;
  const data = snapshot.data;
  const state = data?.estado ?? room?.estado;
  const paymentPhase = state === 'pago_abierto';
  const open = state === 'abierto' || paymentPhase;
  const deadline = paymentPhase ? room?.plazoPago : room?.plazoAdhesion;
  const remaining = deadline && now !== null ? Date.parse(deadline) - now : null;
  const expired = remaining !== null && remaining <= 0;
  const refreshRoom = group.refetch;

  useEffect(() => {
    if (expired) void refreshRoom();
  }, [expired, refreshRoom]);

  if (!room || group.isError) return <section className="wrap section"><LoadState error={group.error} retry={group.refetch} /></section>;
  const unit = variant.data?.unidad;
  const reference = offer.data?.codigoMoneda === room.codigoMoneda ? offer.data.precioMinoristaReferencia : null;
  const max = data ? progress(data.cantidad, data.cantidadMinima).remaining : null;
  const missingBuyers = data ? decimal(String(data.minimoCompradores)).minus(data.compradores) : null;
  const unitStep = ['pieza', 'caja', 'paquete'].includes(unit ?? '') ? '1' : '0.001';
  const reserve = missingBuyers?.gt(1) ? missingBuyers.minus(1).times(unitStep) : '0';
  const offerCapacity = data && offer.data?.cantidadMaxima ? decimal(offer.data.cantidadMaxima).minus(data.cantidad).minus(reserve) : null;
  const enabled = remaining !== null && remaining > 0 && state === 'abierto' && !!data && !snapshot.isError && !!variant.data && !!offer.data && !offer.isError && !(offerCapacity?.lte(0));

  return <section className="wrap section">
    <Link className="text-link" href={`/ofertas/${room.ofertaId}`}>← Volver a la oferta</Link>
    <AccessNotice state={accessState} />
    <div className="room-layout">
      <div><span className="eyebrow">Compra colectiva · {room.codigoGrupo}</span><h1>{offer.data?.titulo ?? 'Compra colectiva'}</h1>
        <Price value={room.precioFijado} reference={reference} currency={room.codigoMoneda} />
        <p>Precio fijado por {unit ?? 'unidad'}</p>
        {enabled && <a href="#participar" className="text-link room-jump">Ir a participar ↓</a>}
        <div className="card room-progress">
          <div className="split"><h2>Avance del lote</h2><span className="network">{state === 'listo_para_compra' ? 'Lote completado' : state === 'cancelado' ? 'Lote cancelado' : open && (expired || data?.minimosPagados) ? 'Cierre en curso' : paymentPhase ? 'Etapa de pago' : 'Adhesión abierta'}</span></div>
          {!data || snapshot.isError ? <LoadState error={snapshot.error} retry={snapshot.refetch} /> : <>
            <h3>Unidades reservadas</h3>
            <Meter current={data.cantidad} minimum={data.cantidadMinima} unit={unit} />
            <p><strong>{data.compradores} {data.compradores === '1' ? 'comprador' : 'compradores'}</strong> · mínimo de {data.minimoCompradores}</p>
            {state === 'abierto' && !expired && missingBuyers?.gt(0) && <p>{missingBuyers.eq(1) ? 'Falta 1 comprador' : `Faltan ${quantity(missingBuyers)} compradores`} para el mínimo.</p>}
            {open && max?.isZero() && <p>{missingBuyers?.gt(0) ? 'Meta de cantidad alcanzada.' : 'El lote alcanzó sus mínimos de cantidad y compradores.'}</p>}
            {data.cantidadPagada != null && <div className="paid-progress">
              <h3>Unidades pagadas</h3>
              <Meter current={data.cantidadPagada} minimum={data.cantidadMinima} unit={unit} paid />
              <p><strong>{data.compradoresPagados} {data.compradoresPagados === '1' ? 'comprador' : 'compradores'} con pago confirmado</strong> · mínimo de {data.minimoCompradores}</p>
            </div>}
            <small>Última lectura del progreso · {new Date(snapshot.dataUpdatedAt).toLocaleTimeString('es-BO', { timeZone: 'America/La_Paz' })}</small>
          </>}
          {open && <p>{paymentPhase ? 'Plazo de pago' : 'Tiempo para adherirse'} · <strong>{remaining === null ? 'Calculando…' : expired ? 'Vencido' : countdown(remaining)}</strong></p>}
        </div>
        {offer.data?.descripcionCondiciones && <section className="room-progress"><h2>Condiciones de la oferta</h2><p>{offer.data.descripcionCondiciones}</p></section>}
        {offer.isError && <LoadState error={offer.error} retry={offer.refetch} />}
        {variant.isError && <LoadState error={variant.error} retry={variant.refetch} />}
      </div>
      <Reservation room={room} unit={unit} enabled={enabled} maximum={offerCapacity?.toFixed()} />
    </div>
  </section>;
}
