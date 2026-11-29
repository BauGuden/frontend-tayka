import type { Metadata } from 'next';
import { DataProvider } from '@/components/data';
import { Brand, StoreHeader } from '@/components/storefront';
import './globals.css';
import './showcase.css';
import './storefront.css';

export const metadata: Metadata = {
  title: 'TAYKA | Compra colectiva',
  description: 'Juntos alcanzamos el precio mayorista.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="es-BO">
    <body>
      <a className="skip" href="#contenido">Ir al contenido</a>
      <DataProvider><StoreHeader /><main id="contenido">{children}</main></DataProvider>
      <footer><div className="wrap showcase-footer">
        <Brand />
        <span>Compra colectiva · Bolivia</span>
      </div></footer>
    </body>
  </html>;
}
