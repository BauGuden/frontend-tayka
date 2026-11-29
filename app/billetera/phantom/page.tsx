import type { Metadata } from 'next';
import { MobilePairing } from '@/components/mobile-pairing';

export const metadata: Metadata = { title: 'Vincular Phantom · TAYKA', referrer: 'no-referrer', robots: { index: false } };

export default function PhantomPage() {
  return <MobilePairing />;
}
