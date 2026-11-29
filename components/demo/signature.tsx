'use client';

import { useState } from 'react';
import type { DemoPayment } from '@/lib/demo-market';
import { accountExplorer } from '@/lib/solana';

export function SignatureProof({ payment }: { payment: DemoPayment }) {
  const [copyStatus, setCopyStatus] = useState('');

  async function copySignature() {
    try {
      await navigator.clipboard.writeText(payment.signature);
      setCopyStatus('Firma copiada.');
    } catch {
      setCopyStatus('Selecciona la firma para copiarla manualmente.');
    }
  }

  return <section className="signature-proof" aria-label="Firma de Solana">
    <div className="signature-head">
      <strong>Firma del mensaje</strong>
      <span className="signature-network">Solana Devnet</span>
    </div>
    <code>{payment.signature}</code>
    <div className="signature-actions">
      <button type="button" className="showcase-button subtle" onClick={() => void copySignature()}>Copiar firma</button>
      <span role="status">{copyStatus}</span>
    </div>
    <dl>
      <dt>{payment.method === 'demo' ? 'Wallet temporal de Solana Kit' : 'Wallet conectada'}</dt>
      <dd>{payment.wallet}</dd>
    </dl>
    <p>Firma de un mensaje demo, sin transacción on-chain.</p>
    {payment.method === 'wallet' && <a className="showcase-inline" href={accountExplorer(payment.wallet)} target="_blank" rel="noreferrer">Ver cuenta en Devnet ↗</a>}
  </section>;
}
