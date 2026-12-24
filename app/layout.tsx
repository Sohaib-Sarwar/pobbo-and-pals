import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import './globals.css';

const display = localFont({ src: '../public/fonts/gabarito-latin-wght-normal.woff2', weight: '400 900', variable: '--display', display: 'swap' });
const read = localFont({ src: '../public/fonts/andika-latin-700-normal.woff2', weight: '700', variable: '--read', display: 'swap', preload: false });

export const metadata: Metadata = {
  title: { default: 'Pobbo & Pals: cartoon friends that talk back', template: '%s | Pobbo & Pals' },
  description: 'Safe, spoken conversations between children and animated cartoon pals, powered by open-source AI.',
  icons: { icon: { url: '/logo/favicon.svg', type: 'image/svg+xml' } },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#dbe6ea' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" className={`${display.variable} ${read.variable}`}><body>{children}</body></html>;
}
