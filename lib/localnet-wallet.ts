import { getWallets } from '@wallet-standard/app';
import type { StandardConnectFeature } from '@wallet-standard/features';
import type { SolanaSignTransactionFeature } from '@solana/wallet-standard-features';
import type { PagoPreparado } from './dto';

const chain = 'solana:localnet' as const;
export const walletRegistry = getWallets();

export function localnetPhantom() {
  return walletRegistry.get().find((wallet) =>
    wallet.name.toLowerCase() === 'phantom' &&
    wallet.chains.includes(chain) &&
    'standard:connect' in wallet.features &&
    'solana:signTransaction' in wallet.features
  );
}

export async function signLocalnetPayment(prepared: PagoPreparado) {
  const wallet = localnetPhantom();
  if (!wallet) throw new Error('Phantom no anuncia compatibilidad con Solana Localnet en este navegador.');
  const connect = wallet.features['standard:connect'] as StandardConnectFeature['standard:connect'];
  const signer = wallet.features['solana:signTransaction'] as SolanaSignTransactionFeature['solana:signTransaction'];
  if (!signer.supportedTransactionVersions.includes('legacy'))
    throw new Error('Phantom no admite el formato de esta transacción.');
  const { accounts } = await connect.connect();
  const account = accounts.find((item) =>
    item.address === prepared.direccion &&
    item.chains.includes(chain) &&
    item.features.includes('solana:signTransaction')
  );
  if (!account) throw new Error('Selecciona en Phantom la billetera vinculada a esta participación.');
  const [{ signedTransaction }] = await signer.signTransaction({
    account,
    chain,
    transaction: Uint8Array.from(atob(prepared.transaccion), (character) => character.charCodeAt(0)),
  });
  return btoa(String.fromCharCode(...signedTransaction));
}
