'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ApiError, post } from '@/lib/api';
import { decimal, money } from '@/lib/commerce';
import type { Cuenta, PagoPreparado, PagoSolana, Participacion } from '@/lib/dto';
import { localnetPhantom, signLocalnetPayment, walletRegistry } from '@/lib/localnet-wallet';

const labels = {
  preparado: 'Pendiente de firma',
  enviado: 'Enviado',
  confirmado: 'Pago confirmado',
  vencido: 'Vencido',
  fallido: 'Pago fallido',
};

const refundLabels = {
  aprobado: 'Reembolso pendiente',
  procesando: 'Reembolso enviado',
  completado: 'Reembolso confirmado',
};

const explorer = (signature: string) => `https://explorer.solana.com/tx/${encodeURIComponent(signature)}?cluster=custom`;
const short = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`;
const sol = (lamports: string) => `${decimal(lamports).div(1000000000).toFixed().replace('.', ',')} SOL de prueba`;
const date = (value: string) => new Date(value).toLocaleString('es-BO', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/La_Paz',
});

function PaymentStatus({ payment }: { payment: PagoSolana }) {
  return <div className="collective-payment-status" aria-live="polite">
    {payment.estado && <p><strong>{labels[payment.estado]}</strong>{payment.estado === 'enviado' && ' · En espera de finalización en Localnet'}</p>}
    {payment.firma && <details><summary>Firma del pago</summary><code>{payment.firma}</code><a className="text-link" href={explorer(payment.firma)} target="_blank" rel="noreferrer">Abrir pago en Solana Explorer</a></details>}
    {payment.motivo && <p>{payment.motivo}</p>}
    {payment.reembolso && <>
      <p><strong>{refundLabels[payment.reembolso.estado]}</strong></p>
      {payment.reembolso.motivo && <p>{payment.reembolso.motivo}</p>}
      {payment.reembolso.firma && <details><summary>Firma del reembolso</summary><code>{payment.reembolso.firma}</code><a className="text-link" href={explorer(payment.reembolso.firma)} target="_blank" rel="noreferrer">Abrir reembolso en Solana Explorer</a></details>}
    </>}
  </div>;
}

export function CollectivePayment({ record, wallets }: { record: Participacion; wallets: Cuenta['billeteras'] }) {
  const client = useQueryClient();
  const [phantom, setPhantom] = useState(false);
  const [prepared, setPrepared] = useState<PagoPreparado | null>(null);
  const [signed, setSigned] = useState<string | null>(null);
  const [selected, setSelected] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const payment = record.pago;
  const groupPath = `commerce/grupos/${record.grupoId}`;
  const path = `${groupPath}/mi-pago`;

  useEffect(() => {
    const update = () => setPhantom(Boolean(localnetPhantom()));
    const unsubscribe = [walletRegistry.on('register', update), walletRegistry.on('unregister', update)];
    const timer = setTimeout(update, 0);
    return () => { clearTimeout(timer); unsubscribe.forEach((off) => off()); };
  }, []);

  async function refresh() {
    await Promise.all([groupPath, `${groupPath}/mi-participacion`, `${groupPath}/progreso`, 'commerce/mi-actividad'].map((key) =>
      client.invalidateQueries({ queryKey: [key] })
    ));
  }

  async function prepare() {
    setError(''); setBusy(true); setSigned(null);
    try {
      const direccion = payment?.direccion ?? (selected || wallets[0]?.direccion);
      setPrepared(await post<PagoPreparado>(`${path}/preparar`, direccion ? { direccion } : {}));
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'No pudimos preparar el pago. Inténtalo de nuevo.');
    } finally { setBusy(false); await refresh(); }
  }

  async function signAndSend() {
    if (!prepared) return;
    setError(''); setBusy(true);
    let wire = signed;
    try {
      wire ??= await signLocalnetPayment(prepared);
      setSigned(wire);
      await post<PagoSolana>(`${path}/enviar`, { intentoId: prepared.id, transaccion: wire });
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : wire
        ? 'No recibimos respuesta de TAYKA. Puedes reenviar la misma transacción firmada.'
        : 'Phantom no completó la firma. Comprueba la billetera o usa el firmador local.');
    } finally { setBusy(false); await refresh(); }
  }

  if (!payment || (!payment.habilitado && !payment.estado)) {
    return record.estado === 'activo' ? <p>El pago de prueba está deshabilitado.</p> : null;
  }

  const review = payment.permitePreparar && payment.estado === 'preparado' && prepared?.id === payment.intentoId ? prepared : null;
  const action = payment.anticipado ? 'Pagar por anticipado' : 'Pagar mi parte';
  return <div className="collective-payment">
    {payment.lamports && <p className="collective-payment-amount"><strong>{sol(payment.lamports)}</strong> · Solana Localnet</p>}
    <PaymentStatus payment={payment} />
    {payment.permitePreparar && !review && <>
      {!payment.direccion && wallets.length > 1 && <label>Billetera para el pago
        <select value={selected || wallets[0]?.direccion} onChange={(event) => setSelected(event.target.value)}>
          {wallets.map(({ direccion }) => <option value={direccion} key={direccion}>{short(direccion)}</option>)}
        </select>
      </label>}
      <button type="button" className="button" disabled={busy} onClick={prepare}>{busy ? 'Preparando…' : action}</button>
    </>}
    {review && <div className="collective-payment-review">
      <h3>Revisa tu pago</h3>
      <dl>
        {review.moneda !== 'SOL' && <><dt>Importe de la participación</dt><dd>{money(review.monto, review.moneda)}</dd></>}
        <dt>Importe en Localnet</dt><dd>{sol(review.lamports)}</dd>
        {review.comisionLamports && <><dt>Comisión estimada</dt><dd>{sol(review.comisionLamports)}</dd></>}
        <dt>Billetera de origen</dt><dd>{short(review.direccion)}</dd>
        <dt>Tesorería</dt><dd>{short(review.tesoreria)}</dd>
        <dt>Plazo actual</dt><dd>{date(payment.venceEn ?? review.venceEn)} (Bolivia)</dd>
      </dl>
      <p>Si el lote vence sin alcanzar los mínimos pagados, TAYKA registrará la devolución a tu billetera. La comisión de red se cobra por separado.</p>
      {phantom && <button type="button" className="button" disabled={busy} onClick={signAndSend}>
        {busy ? 'Procesando…' : signed ? 'Reenviar el mismo pago' : 'Firmar con Phantom'}
      </button>}
      <details open={!phantom}>
        <summary>Firmar con un keypair local</summary>
        {!phantom && <p>Phantom no ofrece firma en Localnet en este navegador.</p>}
        <p>Ejecuta el firmador desde el backend con tu sesión de TAYKA y el keypair de la billetera indicada.</p>
        <code>pnpm pago:local {record.grupoId} /ruta/comprador.json</code>
      </details>
    </div>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
