'use client';

import { useState } from 'react';
import { useConnect, useConnectedWallet, useDisconnect, useIsWalletReady, useSignMessage, useWallets } from '@solana/kit-plugin-wallet/react';
import { accountExplorer, demoMessage, devnetSlot, encodeSignature, solana } from '@/lib/solana';
import { decimal, money, savings } from '@/lib/commerce';
import type { GrupoCompra } from '@/lib/dto';

export function DevnetCheck() {
  const [result, setResult] = useState('');
  const [pending, setPending] = useState(false);

  async function check() {
    setPending(true);
    setResult('');
    try {
      setResult(`Devnet respondió · slot ${await devnetSlot()}`);
    } catch {
      setResult('Devnet no respondió. Puedes volver a intentarlo.');
    } finally {
      setPending(false);
    }
  }

  return <><button className="button secondary" disabled={pending} onClick={check}>{pending ? 'Consultando…' : 'Comprobar conexión Devnet'}</button>
    <p role="status">{result}</p></>;
}

export function Participation({ room, reference, unit, maximum, enabled }: {
  room: GrupoCompra; reference: string | null; unit?: string; maximum?: string; enabled: boolean;
}) {
  const wallets = useWallets(solana);
  const connected = useConnectedWallet(solana);
  const ready = useIsWalletReady(solana);
  const connect = useConnect(solana);
  const disconnect = useDisconnect(solana);
  const sign = useSignMessage(solana);
  const [amount, setAmount] = useState('');
  const [receipt, setReceipt] = useState<{ address: string; signature: string; amount: string; total: string }>();
  const address = connected?.account.address;
  const canSign = connected?.account.features.includes('solana:signMessage');
  const whole = unit === 'pieza' || unit === 'caja' || unit === 'paquete';
  const valid = /^\d{1,12}(\.\d{1,3})?$/.test(amount) && decimal(amount).gt(0) &&
    (!whole || decimal(amount).isInteger()) && (!maximum || decimal(amount).lte(maximum));
  const total = valid ? money(decimal(room.precioFijado).times(amount), room.codigoMoneda) : null;
  const saving = savings(room.precioFijado, reference);
  const state = sign.isRunning ? 'awaiting_signature' : receipt ? 'demo_signed' : address ? 'reviewing' : 'wallet_required';

  return <aside id="participar" className="card participate" data-state={state}>
    <span className="demo-label">Demo — no registra una compra</span>
    <h2>Participar</h2><p>Solana Devnet · Firma de mensaje · Sin comisión</p>
    {!enabled ? <p role="status">La adhesión no está disponible en este momento.</p> : !ready ?
      <p role="status">Buscando wallets…</p> : !address ? <>
        <p>Conecta una wallet compatible con Wallet Standard en Devnet.</p>
        {wallets.length ? wallets.map(wallet => <button className="button" key={wallet.name}
          disabled={connect.isRunning} onClick={() => { setReceipt(undefined); connect.dispatch(wallet); }}>Conectar {wallet.name}</button>)
          : <p role="status">No se detectó una wallet compatible. Abre TAYKA en el navegador de tu wallet o habilita su extensión.</p>}
        {connect.error && <p role="alert">La conexión no se completó. Intenta nuevamente y revisa la red de tu wallet.</p>}
      </> : <>
        <div className="split"><strong>{address.slice(0, 6)}…{address.slice(-4)}</strong>
          <button className="quiet" disabled={disconnect.isRunning || sign.isRunning} onClick={() => { setReceipt(undefined); disconnect.dispatch(); }}>Desconectar</button></div>
        {!canSign && <p role="alert">Esta cuenta no permite firmar mensajes.</p>}
        <form onSubmit={async event => {
          event.preventDefault();
          if (!enabled || Date.now() >= Date.parse(room.plazoAdhesion) || !total || !canSign || sign.isRunning) return;
          setReceipt(undefined);
          try {
            const signature = await sign.dispatchAsync(demoMessage(room.id, amount, address, total));
            setReceipt({ address, amount, total, signature: encodeSignature(signature) });
          } catch {
            // The action hook exposes the failure and allows another demo attempt.
          }
        }}>
          <label>Cantidad {unit && `(${unit})`}<input inputMode={whole ? 'numeric' : 'decimal'} value={amount}
            disabled={sign.isRunning} onChange={e => { setAmount(e.target.value.replace(',', '.')); setReceipt(undefined); }} /></label>
          {amount && !valid && <p role="status">Ingresa una cantidad positiva {whole ? 'entera' : 'con hasta tres decimales'}{maximum ? ` y de hasta ${maximum}` : ''}.</p>}
          {total && <p><strong>Total de referencia · {total}</strong>{saving && <><br />Ahorro · {money(saving.amount.times(amount), room.codigoMoneda)}</>}</p>}
          <button className="button" disabled={!total || !canSign || sign.isRunning}>{sign.isRunning ? 'Esperando firma…' : 'Firmar mensaje demo'}</button>
        </form>
        {sign.error && <p role="alert">La firma no se completó. Revisa tu wallet y vuelve a intentarlo.</p>}
        {receipt?.address === address && <div className="receipt" role="status">
          <h3>Mensaje demo firmado</h3><p>{receipt.amount} {unit} · {receipt.total}</p>
          <p>Firma de mensaje</p><code>{receipt.signature}</code>
          <p><a className="text-link" href={accountExplorer(address)} target="_blank" rel="noreferrer">Ver cuenta en Solana Explorer ↗</a></p>
        </div>}
      </>}
  </aside>;
}
