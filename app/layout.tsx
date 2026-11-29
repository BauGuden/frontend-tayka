import type { Metadata } from 'next';
import Link from 'next/link';
import { DataProvider } from '@/components/data';
import { ShowcaseNav } from '@/components/demo/session';
import './globals.css';
import './showcase.css';

export const metadata: Metadata = {
  title: 'TAYKA | Compra colectiva',
  description: 'Juntos alcanzamos el precio mayorista.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="es-BO">
    <body>
      <a className="skip" href="#contenido">Ir al contenido</a>
      <ShowcaseNav />
      <DataProvider><main id="contenido">{children}</main></DataProvider>
      <footer><div className="wrap showcase-footer">
        <Link href="/" className="logo">✳ TAYKA</Link>
        <span>Compra colectiva · Bolivia</span>
        <Link href="/en-vivo">Versión conectada al backend</Link>
      </div></footer>
    </body>
  </html>;
}
