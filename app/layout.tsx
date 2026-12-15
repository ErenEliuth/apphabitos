import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import PwaRegister from '@/components/PwaRegister';
import '@/styles/globals.css';

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'AppHabitos - Seguimiento de Hábitos',
  description: 'Aplicación PWA para seguir y planificar tus hábitos diarios',
  manifest: '/manifest.json',
  icons: {
    icon: '/icons/icon-192.png',
    apple: '/icons/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'AppHabitos',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={geist.variable}>
      <body className="min-h-screen bg-white text-ink font-sans">
        <PwaRegister />
        <div className="mx-auto max-w-sm px-5 pb-10">{children}</div>
      </body>
    </html>
  );
}
