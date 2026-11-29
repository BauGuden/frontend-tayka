'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useConnect, useConnectedWallet, useDisconnect, useIsWalletReady, useSignMessage, useWallets } from '@solana/kit-plugin-wallet/react';
import { useState } from 'react';
import { post } from '@/lib/api';
import { signatureBase64Url, solana } from '@/lib/solana';
import type { Cuenta } from '@/lib/dto';

const short = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`;

export function WalletLink({ wallets: stored, onAddress }: { wallets: Cuenta['billeteras']; onAddress?: (address: string) => void }) {
  const client = useQueryClient();
  const detected = useWallets(solana);
  const ready = useIsWalletReady(solana);
  const connected = useConnectedWallet(solana);
  const connect = useConnect(solana);
  const disconnect = useDisconnect(solana);
  const sign = useSignMessage(solana);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [mobileUrl, setMobileUrl] = useState('');
  const address = connected?.account.address;
  const verified = stored.some((wallet) => wallet.direccion === address);
  const phantom = detected.find((wallet) => wallet.name.toLowerCase() === 'phantom');
  const otherWallets = detected.filter((wallet) => wallet !== phantom);

  async function linkWallet() {
    if (!address || pending) return;
    setPending(true); setError('');
    try {
      const challenge = await post<{ mensaje: string }>('auth/solana/challenge', { direccion: address });
      const signature = await sign.dispatchAsync(new TextEncoder().encode(challenge.mensaje));
      await post('auth/solana/verify', { direccion: address, firma: signatureBase64Url(signature) });
      await client.invalidateQueries({ queryKey: ['auth/sesion'] });
      onAddress?.(address);
    } catch (cause) {
      setError(cause instanceof Error && cause.name === 'Error' ? cause.message : 'La firma no se completó. Revisa tu billetera e inténtalo de nuevo.');
    } finally { setPending(false); }
  }

  async function openPhantom() {
    if (!/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform))) {
      window.open('https://phantom.com/download', '_blank', 'noopener,noreferrer');
      return;
    }
    if (location.protocol !== 'https:') {
      setError('Abre la versión HTTPS de TAYKA para vincular Phantom en tu teléfono.');
      return;
    }
    setPending(true); setError('');
    try {
      const { ticket } = await post<{ ticket: string }>('auth/solana/mobile');
      const pairing = new URL('/billetera/phantom', location.origin);
      pairing.hash = ticket;
      setMobileUrl(`https://phantom.app/ul/browse/${encodeURIComponent(pairing.toString())}?ref=${encodeURIComponent(location.origin)}`);
    } catch { setError('No pudimos abrir el enlace de Phantom. Inténtalo de nuevo.'); }
    finally { setPending(false); }
  }

  return <div className="wallet-setup" id="billetera">
    <h3>Billetera Solana</h3>
    {stored.length > 0 && (onAddress ? <label>Billeteras verificadas<select defaultValue={stored[0]?.direccion} onChange={(event) => onAddress(event.target.value)}>
      {stored.map((wallet) => <option key={wallet.direccion} value={wallet.direccion}>{short(wallet.direccion)}</option>)}
    </select></label> : <p>Verificadas · {stored.map((wallet) => short(wallet.direccion)).join(' · ')}</p>)}
    {!ready ? <p role="status">Buscando billeteras…</p> : address ? <>
      <p>{short(address)} · {verified ? 'Verificada' : 'Conectada'}</p>
      {verified ? onAddress && <button type="button" className="button secondary" onClick={() => onAddress(address)}>Usar esta billetera</button>
        : <button type="button" className="button" disabled={pending || !connected?.account.features.includes('solana:signMessage')} onClick={linkWallet}>{pending ? 'Esperando la firma…' : 'Firmar y vincular billetera'}</button>}
      <button type="button" className="quiet" disabled={pending || disconnect.isRunning} onClick={() => disconnect.dispatch()}>Desconectar</button>
    </> : <>
      <p>Conecta Phantom y firma un mensaje para verificar la dirección. La firma no genera ningún cobro.</p>
      <button type="button" className="button" disabled={connect.isRunning || pending} onClick={() => phantom ? connect.dispatch(phantom) : void openPhantom()}>{phantom ? 'Conectar Phantom' : 'Abrir Phantom'}</button>
      {mobileUrl && !stored.length && <><a href={mobileUrl} className="button secondary" rel="noreferrer">Continuar en Phantom</a><p role="status">Firma en Phantom y vuelve aquí para continuar.</p>
        <button type="button" className="quiet" onClick={() => void client.invalidateQueries({ queryKey: ['auth/sesion'] })}>Actualizar billeteras</button></>}
      {otherWallets.length > 0 && <details><summary>Usar otra billetera</summary>{otherWallets.map((wallet) => <button type="button" className="button secondary" key={wallet.name} disabled={connect.isRunning} onClick={() => connect.dispatch(wallet)}>Conectar {wallet.name}</button>)}</details>}
    </>}
    {(error || Boolean(connect.error)) && <p role="alert">{error || 'No se pudo conectar la billetera. Inténtalo de nuevo.'}</p>}
  </div>;
}
