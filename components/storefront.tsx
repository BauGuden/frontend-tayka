'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShowcaseNav } from './demo/session';

export function Brand() {
  return <Link href="/" className="store-brand" aria-label="TAYKA · inicio"><Image src="/brand/tayka-marca.webp" width={42} height={42} alt="" /><span>TAYKA</span></Link>;
}

export function StoreHeader() {
  const path = usePathname();
  if (path === '/demo' || path.startsWith('/demo/')) return <ShowcaseNav />;

  return <header className="store-header">
    <div className="wrap store-main-nav">
      <Brand />
      <form className="store-search" action="/mercado" method="get">
        <input type="search" name="nombre" aria-label="Buscar en TAYKA" placeholder="Busca productos, marcas y más" maxLength={220} />
        <button type="submit" aria-label="Buscar"><span className="search-icon" aria-hidden="true" /></button>
      </form>
      <Link href="/actividad" className="store-account" aria-current={path === '/actividad' ? 'page' : undefined}><span className="account-icon" aria-hidden="true" /> Mi cuenta</Link>
    </div>
    <nav className="wrap store-links" aria-label="Principal">
      <Link href="/" aria-current={path === '/' ? 'page' : undefined}>Inicio</Link>
      <Link href="/mercado" aria-current={path === '/mercado' ? 'page' : undefined}>Catálogo</Link>
      <Link href="/#compras-colectivas" aria-current={path.startsWith('/compras-colectivas/') ? 'page' : undefined}>Compras colectivas</Link>
      <Link href="/#como-funciona">Cómo funciona</Link>
    </nav>
  </header>;
}
