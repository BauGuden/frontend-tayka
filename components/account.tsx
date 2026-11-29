'use client';

import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { Cuenta, Participacion } from '@/lib/dto';
import { ApiError, apiUrl, get, post } from '@/lib/api';
import { money, quantity } from '@/lib/commerce';
import { CollectivePayment } from './collective-payment';
import { LoadState, useApi } from './data';
import dynamic from 'next/dynamic';

const WalletLink = dynamic(() => import('./wallet-link').then((module) => module.WalletLink), { ssr: false });

export function useAccount() {
  return useQuery({
    queryKey: ['auth/sesion', {}],
    queryFn: async ({ signal }) => {
      try { return await get<Cuenta>('auth/sesion', {}, signal); }
      catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    refetchOnWindowFocus: 'always',
  });
}

export function GoogleAccess({ next }: { next?: string }) {
  const availability = useApi<{ google: boolean }>('auth/disponibilidad');
  if (availability.isError) return <LoadState error={availability.error} retry={availability.refetch} />;
  if (availability.isPending) return <p role="status">Comprobando el acceso con Google…</p>;
  if (!availability.data?.google) return <p className="notice">El acceso con Google está pendiente de configuración.</p>;
  return <a className="button google-button" href={apiUrl('auth/google', next ? { volver: next } : {})}><span aria-hidden="true">G</span> Continuar con Google</a>;
}

export function AccessNotice({ state }: { state?: string }) {
  const messages: Record<string, string> = {
    cancelado: 'El acceso con Google se canceló o venció. Puedes intentarlo de nuevo.',
    'correo-existente': 'Ese correo ya pertenece a una cuenta de Tayka. Contacta con soporte para recuperar el acceso.',
    error: 'No se pudo completar el acceso con Google. Inténtalo de nuevo.',
  };
  return state && messages[state] ? <p className="notice" role="status">{messages[state]}</p> : null;
}

export function ParticipationStatus({ record }: { record: Participacion }) {
  const labels: Record<string, string> = { activo: 'Participación registrada', retirado: 'Retirada', reemplazado: 'Reemplazada', cancelado: 'Cancelada', completado: 'Participación completada' };
  return <><span className="network">{labels[record.estado] ?? record.estado}</span>
    <p>{quantity(record.cantidad)} · {record.modalidadEntrega === 'envio' ? 'Envío' : 'Retiro'}{record.totalAdeudado && <> · {money(record.totalAdeudado, record.moneda)}</>}</p>
    </>;
}

export function Account({ accessState }: { accessState?: string }) {
  const session = useAccount();
  const history = useApi<Participacion[]>('commerce/mi-actividad', {}, Boolean(session.data), true);
  const client = useQueryClient();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const noSession = session.data === null;
  return <section className="wrap section account-page">
    <h1>Mi cuenta</h1>
    <AccessNotice state={accessState} />
    {!session.data ? noSession ? <div className="card account-card"><h2>Accede a TAYKA</h2><GoogleAccess /><p><Link href="/registro" className="text-link">Crear una cuenta</Link></p></div>
      : <LoadState error={session.error} retry={session.refetch} /> : <>
      <div className="card account-card"><div className="split"><h2>{session.data.usuario.nombres}</h2>
        <button className="button secondary" disabled={pending} onClick={async () => {
          setError(''); setPending(true);
          try {
            await post('auth/salir');
            await client.cancelQueries({ queryKey: ['auth/sesion'] });
            client.setQueryData(['auth/sesion', {}], null);
            client.removeQueries({ predicate: (query) => String(query.queryKey[0]).includes('/mi-') });
          } catch { setError('No pudimos cerrar la sesión. Inténtalo de nuevo.'); }
          finally { setPending(false); }
        }}>Cerrar sesión</button></div>
        <p>{session.data.usuario.correoElectronico}</p>{error && <p role="alert">{error}</p>}
        <Link href="/tienda" className="text-link">Abrir o administrar mi tienda</Link>
        <WalletLink wallets={session.data.billeteras} />
      </div>
      <h2>Mis participaciones</h2>
      {!history.data ? <LoadState error={history.error} retry={history.refetch} /> : history.data.length ? <div className="grid">
        {history.data.map((record) => <article key={record.id} className="card"><h3>{record.titulo}</h3><ParticipationStatus record={record} /><CollectivePayment record={record} wallets={session.data!.billeteras} /><Link href={`/compras-colectivas/${record.grupoId}`} className="text-link">Ver compra colectiva</Link></article>)}
      </div> : <p className="notice">Aquí aparecerán tus participaciones cuando te unas a un lote.</p>}
    </>}
  </section>;
}
