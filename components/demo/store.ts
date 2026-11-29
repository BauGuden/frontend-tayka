'use client';

import { useSyncExternalStore } from 'react';
import { createDemoAccount, normalizeEmail, verifyDemoPassword } from '@/lib/demo-auth';
import { addDemoListing, addDemoOrder, findDemoProfile, initialState, type DemoOrder, type DemoState, type ProfileId } from '@/lib/demo-market';

const key = 'tayka-showcase-v1';
const event = 'tayka-showcase:update';
let storageUnavailable = false;
let cache: { raw: string | null; state: DemoState } = { raw: null, state: initialState };

function subscribe(callback: () => void) {
  window.addEventListener(event, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(event, callback);
    window.removeEventListener('storage', callback);
  };
}

function readState() {
  if (storageUnavailable) return cache.state;
  try {
    const raw = localStorage.getItem(key);
    if (raw === cache.raw) return cache.state;
    const decoded: Partial<DemoState> | null = raw ? JSON.parse(raw) : null;
    const state: DemoState = {
      orders: Array.isArray(decoded?.orders) ? decoded.orders : [],
      accounts: Array.isArray(decoded?.accounts) ? decoded.accounts : [],
      listedProducts: Array.isArray(decoded?.listedProducts) ? decoded.listedProducts : [],
      profile: typeof decoded?.profile === 'string' ? decoded.profile : null,
    };
    if (state.profile && !findDemoProfile(state, state.profile)) state.profile = null;
    cache = { raw, state };
    return state;
  } catch {
    return cache.state;
  }
}

export function useDemoState() {
  return useSyncExternalStore(subscribe, readState, () => initialState);
}

function update(mutation: (state: DemoState) => DemoState) {
  function commit() {
    const state = mutation(readState());
    const raw = JSON.stringify(state);
    try {
      localStorage.setItem(key, raw);
    } catch {
      storageUnavailable = true;
    }
    cache = { raw, state };
    window.dispatchEvent(new Event(event));
  }
  return navigator.locks ? navigator.locks.request(key, commit) : Promise.resolve().then(commit);
}

export const setDemoProfile = (profile: ProfileId | null) => update(state => ({ ...state, profile }));
export const recordDemoOrder = (order: DemoOrder) => update(state => addDemoOrder(state, order));
export const resetDemo = () => update(state => ({ ...state, profile: null, orders: [], listedProducts: [] }));
export const publishDemoListing = (draft: Parameters<typeof addDemoListing>[1]) => update(state => addDemoListing(state, draft));

export async function registerDemoAccount(name: string, email: string, password: string) {
  const account = await createDemoAccount(name, email, password);
  await update(state => {
    if (state.accounts.some(existing => existing.email === account.email)) {
      throw new Error('Ya existe una cuenta de prueba con ese correo. Puedes iniciar sesión.');
    }
    return { ...state, profile: account.id, accounts: [...state.accounts, account] };
  });
  return account.id;
}

export async function loginDemoAccount(email: string, password: string) {
  const account = readState().accounts.find(account => account.email === normalizeEmail(email));
  if (!account || !await verifyDemoPassword(account, password)) {
    throw new Error('El correo o la contraseña no coinciden con una cuenta de este navegador.');
  }
  await setDemoProfile(account.id);
  return account.id;
}
