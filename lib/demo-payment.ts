import { createSignableMessage, generateKeyPairSigner, verifySignature } from '@solana/kit';
import { decimal } from './commerce';
import { demoMessage, encodeSignature } from './solana';
import type { DemoPayment } from './demo-market';

export const demoRate = '1000';

export function quoteSol(total: string) {
  return decimal(total).div(demoRate).toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
}

type Intent = { product: string; amount: number; total: string; id: string; sol: string };

export function paymentIntent({ product, amount, total, id, sol }: Intent, wallet: string) {
  return demoMessage(product, String(amount), wallet, `Bs ${total} / ${sol} SOL (cotización ficticia)`, id);
}

export async function signDemoPayment(intent: Intent): Promise<DemoPayment> {
  const signer = await generateKeyPairSigner();
  const message = paymentIntent(intent, signer.address);
  const [signatures] = await signer.signMessages([createSignableMessage(message)]);
  const signature = signatures[signer.address];
  if (!signature || !await verifySignature(signer.keyPair.publicKey, signature, message)) {
    throw new Error('La firma de prueba no se pudo verificar.');
  }
  return { wallet: signer.address, signature: encodeSignature(signature), method: 'demo', sol: intent.sol };
}
