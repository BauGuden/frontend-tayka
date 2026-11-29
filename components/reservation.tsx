'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError, post } from '@/lib/api';
import { decimal, money } from '@/lib/commerce';
import type { Ciudad, DestinoOferta, GrupoCompra, Participacion } from '@/lib/dto';
import { GoogleAccess, ParticipationStatus, useAccount } from './account';
import { LoadState, useApi } from './data';
import { CollectivePayment } from './collective-payment';

const WalletLink = dynamic(() => import('./wallet-link').then((module) => module.WalletLink), { ssr: false });

export function Reservation({ room, unit, maximum, enabled }: { room: GrupoCompra; unit?: string; maximum?: string; enabled: boolean }) {
  const client = useQueryClient();
  const session = useAccount();
  const previous = useApi<{ participacion: Participacion | null }>(`commerce/grupos/${room.id}/mi-participacion`, {}, Boolean(session.data), true);
  const destinations = useApi<DestinoOferta[]>(`commerce/ofertas/${room.ofertaId}/destinos`, { limit: '100' });
  const cities = useApi<Ciudad[]>('geography/ciudades', { limit: '100' });
  const [wallet, setWallet] = useState('');
  const [destination, setDestination] = useState('');
  const [amount, setAmount] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const option = destinations.data?.find((item) => item.id === destination);
  const address = session.data?.billeteras.find((item) => item.direccion === wallet)?.direccion ?? session.data?.billeteras[0]?.direccion;
  const whole = unit === 'pieza' || unit === 'caja' || unit === 'paquete';
  const valid = /^\d{1,13}(\.\d{1,3})?$/.test(amount) && decimal(amount).gt(0) && (!whole || decimal(amount).isInteger()) && (!maximum || decimal(amount).lte(maximum));
  const subtotal = valid ? decimal(room.precioFijado).times(amount) : null;
  const total = subtotal && option ? subtotal.plus(option.costoEnvioEstimado) : null;
  const unauthenticated = session.data === null;

  return <aside className="card participate" id="participar">
    <h2>{previous.data?.participacion ? "Tu participación" : "Reserva tu parte"}</h2>
    {previous.data?.participacion ? <><ParticipationStatus record={previous.data.participacion} /><CollectivePayment record={previous.data.participacion} wallets={session.data?.billeteras ?? []} /><Link href="/actividad" className="text-link">Ver mis participaciones</Link></> : <>
      {!enabled && <p role="status">Esta compra colectiva no admite nuevas participaciones en este momento.</p>}
      <form onSubmit={async (event) => {
        event.preventDefault();
        if (!enabled || !address || !option || !total || pending || !previous.data) return;
        setPending(true); setError('');
        try {
          const participacion = await post<Participacion>(`commerce/grupos/${room.id}/participaciones`, { cantidad: amount, destinoId: option.id, direccion: address });
          client.setQueryData([`commerce/grupos/${room.id}/mi-participacion`, {}], { participacion });
          await Promise.all([client.invalidateQueries({ queryKey: [`commerce/grupos/${room.id}/progreso`] }), client.invalidateQueries({ queryKey: [`commerce/grupos/${room.id}`] }), client.invalidateQueries({ queryKey: ['commerce/mi-actividad'] })]);
        } catch (cause) { setError(cause instanceof ApiError ? cause.message : 'No pudimos registrar la participación. Puedes reintentar.'); }
        finally { setPending(false); }
      }}>
        <label>Cantidad {unit && `(${unit})`}<input inputMode={whole ? 'numeric' : 'decimal'} value={amount} disabled={pending} onChange={(event) => setAmount(event.target.value.replace(',', '.'))} /></label>
        {amount && !valid && <p role="status">Ingresa una cantidad positiva {whole ? 'entera' : 'con hasta tres decimales'}{maximum ? ` de hasta ${maximum}` : ''}.</p>}
        {!destinations.data ? <LoadState error={destinations.error} retry={destinations.refetch} /> : destinations.data.length > 0 ? <label>Entrega o retiro<select value={destination} onChange={(event) => setDestination(event.target.value)} disabled={pending}>
          <option value="">Selecciona una opción</option>
          {destinations.data.map((item) => <option key={item.id} value={item.id}>{item.modalidadEntrega === 'retiro' ? 'Retiro' : 'Envío'} · {cities.data?.find((city) => city.id === item.ciudadId)?.nombre ?? 'Ciudad de destino'} · {money(item.costoEnvioEstimado, room.codigoMoneda)}</option>)}
        </select></label> : <p>No hay destinos de entrega disponibles.</p>}
        {subtotal && <p>Subtotal por productos <strong>{money(subtotal, room.codigoMoneda)}</strong>{total && <><br />Total estimado con entrega <strong>{money(total, room.codigoMoneda)}</strong></>}</p>}
        {enabled && session.data && previous.data && address && <button className="button" disabled={!total || pending}>{pending ? 'Registrando…' : 'Registrar participación'}</button>}
      </form>
      {error && <p role="alert">{error}</p>}
      {enabled && (unauthenticated ? <GoogleAccess next={`/compras-colectivas/${room.id}`} /> : !session.data ? <LoadState error={session.error} retry={session.refetch} /> :
        previous.isError ? <LoadState error={previous.error} retry={previous.refetch} /> :
        !address || session.data.billeteras.length > 1 ? <WalletLink wallets={session.data.billeteras} onAddress={setWallet} /> :
        <p className="wallet-confirmed">Billetera verificada · {address.slice(0, 6)}…{address.slice(-4)}</p>)}
      <p className="checkout-label">El registro reserva tu parte del lote.</p>
    </>}
  </aside>;
}
