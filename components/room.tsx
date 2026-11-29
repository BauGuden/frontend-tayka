'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import type { GrupoCompra, Oferta, ProgresoGrupo, Variante } from '@/lib/dto';
import { decimal, progress, quantity } from '@/lib/commerce';
import { LoadState, useApi } from './data';
import { Meter, Price } from './catalog';

const Participation = dynamic(() => import('./wallet').then(module => module.Participation), { ssr: false });

function countdown(milliseconds: number) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const days = Math.floor(seconds / 86400);
  return `${days ? days + ' d ' : ''}${Math.floor(seconds / 3600) % 24} h ${Math.floor(seconds / 60) % 60} min ${seconds % 60} s`;
}

export function Room({ id }: { id: string }) {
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
  const remaining = room && now !== null ? Date.parse(room.plazoAdhesion) - now : null;
  const expired = remaining !== null && remaining <= 0;
  const refreshRoom = group.refetch;

  useEffect(() => {
    if (expired) void refreshRoom();
  }, [expired, refreshRoom]);

  if (!room || group.isError) return <section className="wrap section"><LoadState error={group.error} retry={group.refetch} /></section>;
  const data = snapshot.data;
  const unit = variant.data?.unidad;
  const reference = offer.data?.codigoMoneda === room.codigoMoneda ? offer.data.precioMinoristaReferencia : null;
  const max = data ? progress(data.cantidad, data.cantidadMinima).remaining : null;
  const offerCapacity = data && offer.data?.cantidadMaxima ? decimal(offer.data.cantidadMaxima).minus(data.cantidad) : null;
  const enabled = remaining !== null && remaining > 0 && room.estado === 'abierto' && !!data && !snapshot.isError && !!variant.data && !!offer.data && !offer.isError && !(offerCapacity?.lte(0));
  const missingBuyers = data ? decimal(String(data.minimoCompradores)).minus(data.compradores) : null;

  return <section className="wrap section">
    <Link className="text-link" href={`/ofertas/${room.ofertaId}`}>← Volver a la oferta</Link>
    <div className="room-layout">
      <div><span className="eyebrow">Sala {room.codigoGrupo}</span><h1>{offer.data?.titulo ?? 'Sala de compra'}</h1>
        <Price value={room.precioFijado} reference={reference} currency={room.codigoMoneda} />
        <p>Precio fijado por {unit ?? 'unidad'}</p>
        {enabled && <a href="#participar" className="text-link room-jump">Ir a participar ↓</a>}
        <div className="card room-progress">
          <div className="split"><h2>Avance del lote</h2><span className="network">{room.estado === 'pago_abierto' ? 'Etapa de pago' : expired ? 'Plazo vencido' : 'Adhesión abierta'}</span></div>
          {!data || snapshot.isError ? <LoadState error={snapshot.error} retry={snapshot.refetch} /> : <>
            <Meter current={data.cantidad} minimum={data.cantidadMinima} unit={unit} />
            <p><strong>{data.compradores} compradores</strong> · mínimo de {data.minimoCompradores}</p>
            {missingBuyers?.gt(0) && <p>{missingBuyers.eq(1) ? 'Falta 1 comprador' : `Faltan ${quantity(missingBuyers)} compradores`} para el mínimo.</p>}
            {max?.isZero() && <p>Meta de cantidad alcanzada.</p>}
            <small>Última lectura del progreso · {new Date(snapshot.dataUpdatedAt).toLocaleTimeString('es-BO', { timeZone: 'America/La_Paz' })}</small>
          </>}
          <p>Tiempo para adherirse · <strong>{remaining === null ? 'Calculando…' : expired ? 'Vencido' : countdown(remaining)}</strong></p>
        </div>
        {offer.isError && <LoadState error={offer.error} retry={offer.refetch} />}
        {variant.isError && <LoadState error={variant.error} retry={variant.refetch} />}
      </div>
      <Participation room={room} reference={reference} unit={unit} enabled={enabled} maximum={offerCapacity?.toFixed()} />
    </div>
  </section>;
}
