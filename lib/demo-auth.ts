import type { DemoAccount } from './demo-market';

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function encode(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes));
}

async function hashPassword(password: string, salt: Uint8Array<ArrayBuffer>) {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Abre la demo en HTTPS o localhost para usar el acceso por contraseña.');
  }
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 600_000, hash: 'SHA-256' }, key, 256,
  );
  return encode(new Uint8Array(bits));
}

export async function createDemoAccount(nameInput: string, emailInput: string, password: string): Promise<DemoAccount> {
  const name = nameInput.trim().replace(/\s+/g, ' ');
  const email = normalizeEmail(emailInput);
  if (name.length < 2 || name.length > 60) throw new Error('Escribe un nombre de 2 a 60 caracteres.');
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(email)) throw new Error('Escribe un correo de ejemplo válido.');
  if (password.length < 8 || password.length > 128) throw new Error('Usa una contraseña de 8 a 128 caracteres.');

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const passwordHash = await hashPassword(password, salt);
  const initials = name.split(' ').slice(0, 2).map(part => Array.from(part)[0]).join('').toLocaleUpperCase('es');
  return { id: crypto.randomUUID(), name, email, initials, salt: encode(salt), passwordHash };
}

export async function verifyDemoPassword(account: DemoAccount, password: string) {
  if (password.length < 8 || password.length > 128) return false;
  const salt = Uint8Array.from(atob(account.salt), character => character.charCodeAt(0));
  return (await hashPassword(password, salt)) === account.passwordHash;
}
