'use client';

import { useConnect, useConnectedWallet, useIsWalletReady, useSignMessage, useWallets } from '@solana/kit-plugin-wallet/react';
import { useEffect, useState } from 'react';
import { ApiError, post } from '@/lib/api';
import { signatureBase64Url, solana } from '@/lib/solana';

export function MobilePairing() {
  const [ticket, setTicket] = useState<string>();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [linked, setLinked] = useState(false);
  const wallets = useWallets(solana);
  const ready = useIsWalletReady(solana);
  const connect = useConnect(solana);
  const sign = useSignMessage(solana);
  const address = useConnectedWallet(solana)?.account.address;
  const phantom = wallets.find((wallet) => wallet.name.toLowerCase() === 'phantom');

  useEffect(() => {
    const value = location.hash.slice(1);
    const timer = setTimeout(() => setTicket(/^[\w-]{43}$/.test(value) ? value : ''), 0);
    return () => clearTimeout(timer);
  }, []);

  async function link() {
    if (!ticket || !address || pending) return;
    setError(''); setPending(true);
    try {
      const { mensaje } = await post<{ mensaje: string }>('auth/solana/mobile/challenge', { ticket, direccion: address });
      const signature = await sign.dispatchAsync(new TextEncoder().encode(mensaje));
      await post('auth/solana/mobile/verify', { ticket, direccion: address, firma: signatureBase64Url(signature) });
      history.replaceState(null, '', location.pathname);
      setLinked(true);
    } catch (cause) { setError(cause instanceof ApiError ? cause.message : 'No pudimos verificar la firma. Inténtalo de nuevo.'); }
    finally { setPending(false); }
  }

  return <section className="wrap section"><div className="card account-card">
    <h1>Vincula Phantom</h1>
    {linked ? <p role="status">Billetera verificada. Vuelve al navegador donde iniciaste sesión en TAYKA para continuar.</p> : ticket === undefined || !ready ? <p role="status">Preparando conexión…</p>
      : !ticket ? <p>Abre un enlace nuevo desde tu cuenta de TAYKA.</p>
      : <><p>Firma un mensaje para verificar tu dirección. La firma no genera ningún cobro.</p>
        {address ? <button className="button" type="button" disabled={pending} onClick={() => void link()}>{pending ? 'Esperando firma…' : 'Firmar y vincular'}</button>
          : phantom ? <button className="button" type="button" disabled={connect.isRunning} onClick={() => connect.dispatch(phantom)}>Conectar Phantom</button>
          : <p>Abre este enlace en el navegador de la aplicación Phantom.</p>}
        {(error || Boolean(connect.error)) && <p role="alert">{error || 'No se pudo conectar Phantom.'}</p>}
      </>}
  </div></section>;
}
