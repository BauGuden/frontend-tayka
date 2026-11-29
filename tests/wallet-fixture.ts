import type { Page } from '@playwright/test';

export async function installTestWallet(page: Page, live = false) {
  await page.addInitScript((live) => {
    const address = '11111111111111111111111111111111';
    const account = { address, publicKey: new Uint8Array(32), chains: ['solana:devnet'], features: ['solana:signMessage'] };
    const wallet = {
      version: '1.0.0', name: live ? 'Phantom' : 'Wallet de prueba', icon: 'data:image/png;base64,AA==',
      chains: account.chains, accounts: [account],
      features: {
        'standard:connect': { version: '1.0.0', connect: async () => ({ accounts: [account] }) },
        'standard:disconnect': { version: '1.0.0', disconnect: async () => {} },
        'standard:events': { version: '1.0.0', on: () => () => {} },
        'solana:signMessage': {
          version: '1.0.0',
          signMessage: async ({ message }: { message: Uint8Array }) => {
            const text = new TextDecoder().decode(message);
            if (live ? !text.includes('Vincular billetera') : (!text.includes('Demo — no registra una compra') || text.includes('Cantidad: 1\n'))) throw new Error('Firma rechazada');
            return [{ signedMessage: message, signature: new Uint8Array(64).fill(4) }];
          },
        },
      },
    };
    window.addEventListener('wallet-standard:app-ready', event => {
      (event as CustomEvent<{ register: (value: typeof wallet) => void }>).detail.register(wallet);
    });
  }, live);
}
