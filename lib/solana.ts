import { createClient, devnet, getBase58Decoder } from '@solana/kit';
import { solanaRpcConnection } from '@solana/kit-plugin-rpc';
import { walletWithoutSigner } from '@solana/kit-plugin-wallet';

export const solana = createClient()
  .use(walletWithoutSigner({ chain: 'solana:devnet', storage: null }))
  .use(solanaRpcConnection({ rpcUrl: devnet('https://api.devnet.solana.com') }));

export async function devnetSlot() {
  return (await solana.rpc.getSlot().send({ abortSignal: AbortSignal.timeout(8000) })).toString();
}

export function demoMessage(room: string, amount: string, wallet: string, total: string, id: string = crypto.randomUUID()) {
  return new TextEncoder().encode([
    'TAYKA · Solana Devnet · Demo — no registra una compra',
    `Origen: ${location.origin}`,
    `Wallet: ${wallet}`,
    `Sala: ${room}`,
    `Cantidad: ${amount}`,
    `Total de referencia: ${total}`,
    `Identificador: ${id}`,
  ].join('\n'));
}

export const encodeSignature = getBase58Decoder().decode;
export const accountExplorer = (address: string) => `https://explorer.solana.com/address/${address}?cluster=devnet`;
