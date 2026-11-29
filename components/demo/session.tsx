'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { findDemoProfile, profiles, wholesaler, type ProfileId } from '@/lib/demo-market';
import { DemoDialog } from './dialog';
import { loginDemoAccount, registerDemoAccount, resetDemo, setDemoProfile, useDemoState } from './store';

export function ProfilePicker({ close, onSelected }: { close: () => void; onSelected?: (profile: ProfileId) => void }) {
  const state = useDemoState();
  const active = findDemoProfile(state, state.profile);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const registering = mode === 'register';

  function enter(id: ProfileId) {
    close();
    onSelected?.(id);
  }

  function chooseMode(next: typeof mode) {
    setMode(next);
    setShowPassword(false);
    setError('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '');
    const password = String(data.get('password') ?? '');
    setBusy(true);
    setError('');
    try {
      enter(registering
        ? await registerDemoAccount(String(data.get('name') ?? ''), email, password)
        : await loginDemoAccount(email, password));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo abrir la cuenta de prueba.');
    } finally {
      setBusy(false);
    }
  }

  return <DemoDialog close={close} title="Acceso de demostración" className="account-dialog" blockClose={busy}>
    <div className="account-layout">
      <div className="account-main">
        <span className="showcase-kicker">CUENTA DE DEMOSTRACIÓN</span>
        <h2>{registering ? 'Crea tu cuenta' : active ? 'Tu cuenta TAYKA' : 'Entra a TAYKA'}</h2>
        {active && <div className="account-current">
          <span className="showcase-avatar" aria-hidden="true">{active.initials}</span>
          <span><strong>{active.name}</strong><small>{'email' in active ? active.email : 'Perfil de ejemplo'}</small></span>
          <button type="button" className="quiet" disabled={busy} onClick={async () => { await setDemoProfile(null); close(); }}>Cerrar sesión</button>
        </div>}
        <div className="account-switch" role="group" aria-label="Forma de acceso">
          <button type="button" aria-pressed={!registering} disabled={busy} onClick={() => chooseMode('login')}>Iniciar sesión</button>
          <button type="button" aria-pressed={registering} disabled={busy} onClick={() => chooseMode('register')}>Registrarme</button>
        </div>
        <form className="account-form" key={mode} onSubmit={submit}>
          {registering && <label>Nombre<input name="name" autoComplete="name" required minLength={2} maxLength={60} placeholder="Ej. Valeria Cruz" /></label>}
          <label>Correo de prueba<input name="email" type="email" autoComplete="username" required maxLength={254} placeholder="nombre@ejemplo.test" /></label>
          <div className="account-password-field">
            <label htmlFor="demo-password">Contraseña</label>
            <div className="account-password">
              <input id="demo-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={registering ? 'new-password' : 'current-password'} required
                minLength={registering ? 8 : undefined} maxLength={128} aria-describedby={registering ? 'demo-password-hint' : undefined} />
              <button type="button" disabled={busy} onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                {showPassword ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
          </div>
          {registering && <small id="demo-password-hint">Usa al menos 8 caracteres y datos inventados.</small>}
          {error && <p className="account-error" role="alert">{error}</p>}
          <button className="showcase-button primary full" disabled={busy} type="submit">
            {busy ? 'Comprobando…' : registering ? 'Crear cuenta de prueba' : 'Entrar con correo'} <span aria-hidden="true">→</span>
          </button>
        </form>
        <p className="showcase-muted account-privacy">La cuenta y sus pedidos se guardan en este navegador.</p>
      </div>
      <aside className="account-shortcuts" aria-label="Perfiles de ejemplo">
        <div className="account-photo" aria-hidden="true" />
        <h3>Acceso rápido</h3>
        <p>Entra con un perfil de ejemplo.</p>
        <div className="showcase-profiles">{(onSelected ? profiles : [...profiles, wholesaler]).map(account => <button key={account.id} disabled={busy} type="button" onClick={async () => {
          await setDemoProfile(account.id);
          enter(account.id);
        }}>
          <span className="showcase-avatar" aria-hidden="true">{account.initials}</span>
          <span><strong>{account.name}</strong>{(account.id === state.profile || account.id === wholesaler.id) && <small>{account.id === state.profile ? 'Perfil activo' : 'Cuenta mayorista'}</small>}</span>
          <span aria-hidden="true">→</span>
        </button>)}</div>
        <button type="button" className="quiet" disabled={busy} aria-expanded={confirmReset} onClick={() => setConfirmReset(!confirmReset)}>{confirmReset ? 'Cancelar reinicio' : 'Reiniciar demo'}</button>
        {confirmReset && <div className="account-reset">
          <p>Esto borra las reservas y publicaciones de prueba de este navegador y repone el catálogo inicial.</p>
          <button type="button" className="showcase-button subtle full" onClick={async () => { await resetDemo(); close(); }}>Confirmar reinicio</button>
        </div>}
      </aside>
    </div>
  </DemoDialog>;
}

export function ShowcaseNav() {
  const path = usePathname();
  const live = path !== '/' && !path.startsWith('/demo/');
  const state = useDemoState();
  const user = findDemoProfile(state, state.profile);
  const [picking, setPicking] = useState(false);

  if (live) return <header className="showcase-header">
    <div className="showcase-strip">Catálogo conectado · Solana Devnet</div>
    <div className="wrap showcase-nav">
      <Link className="logo" href="/en-vivo"><span aria-hidden="true">✳</span> TAYKA</Link>
      <nav aria-label="Principal"><Link href="/mercado">Mercado</Link><Link href="/actividad">Mi actividad</Link></nav>
      <Link className="showcase-login" href="/">Ir a la demo ↗</Link>
    </div>
  </header>;

  return <>
    <header className="showcase-header">
      <div className="showcase-strip"><span aria-hidden="true">●</span> Modo demo · compras y pagos simulados</div>
      <div className="wrap showcase-nav">
        <Link className="logo" href="/"><span aria-hidden="true">✳</span> TAYKA</Link>
        <nav aria-label="Principal">
          <Link href="/#mercado">Mercado</Link>
          <Link href="/demo/mayorista" aria-current={path === '/demo/mayorista' ? 'page' : undefined}>Mayoristas</Link>
          <Link href="/demo/actividad" aria-current={path === '/demo/actividad' ? 'page' : undefined}>Mis pedidos</Link>
        </nav>
        <button className="showcase-login" type="button" aria-haspopup="dialog" onClick={() => setPicking(true)}>
          {user && <span className="showcase-avatar" aria-hidden="true">{user.initials}</span>}
          <span className="account-nav-name">{user ? user.name.split(' ')[0] : 'Iniciar sesión'}</span> <span aria-hidden="true">{user ? '⌄' : '↗'}</span>
        </button>
      </div>
    </header>
    {picking && <ProfilePicker close={() => setPicking(false)} />}
  </>;
}
