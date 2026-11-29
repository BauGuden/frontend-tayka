import { createClient, getBase58Decoder } from '@solana/kit';
import { walletWithoutSigner } from '@solana/kit-plugin-wallet';

export const solana = createClient().use(walletWithoutSigner({ chain: 'solana:devnet', storage: null }));

export function demoMessage(room: string, amount: string, wallet: string, total: string, id: string = crypto.randomUUID()) {
  return new TextEncoder().encode([
    'TAYKA · Solana Devnet · Demo — no registra una compra',
    `Origen: ${location.origin}`,
    `Wallet: ${wallet}`,
    `Compra colectiva: ${room}`,
    `Cantidad: ${amount}`,
    `Total de referencia: ${total}`,
    `Identificador: ${id}`,
  ].join('\n'));
}

export const encodeSignature = getBase58Decoder().decode;
export const signatureBase64Url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
export const accountExplorer = (address: string) => `https://explorer.solana.com/address/${address}?cluster=devnet`;
