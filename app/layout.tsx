import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import PwaRegister from '@/components/PwaRegister';
import SplashIntro from '@/components/splash/SplashIntro';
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
  colorScheme: 'light',
  themeColor: '#ffffff',
};

const appleStartupImages = [
  { url: '/splash/apple-splash-1290x2796.png', media: '(device-width: 430px) and (device-height: 932px) and (-webkit-device-pixel-ratio: 3)' },
  { url: '/splash/apple-splash-1179x2556.png', media: '(device-width: 393px) and (device-height: 852px) and (-webkit-device-pixel-ratio: 3)' },
  { url: '/splash/apple-splash-1170x2532.png', media: '(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3)' },
  { url: '/splash/apple-splash-1125x2436.png', media: '(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3)' },
  { url: '/splash/apple-splash-1242x2688.png', media: '(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 3)' },
  { url: '/splash/apple-splash-828x1792.png', media: '(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2)' },
  { url: '/splash/apple-splash-750x1334.png', media: '(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2)' },
];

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
    startupImage: appleStartupImages,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={geist.variable} style={{ backgroundColor: '#ffffff' }} suppressHydrationWarning>
      <body className="min-h-screen bg-white text-ink font-sans">
        {/* Activa la intro de arranque solo en la primera apertura de la sesion */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var k='apphabitos-splash-visto';if(!sessionStorage.getItem(k)&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.dataset.splash='1';sessionStorage.setItem(k,'1');}}catch(e){}",
          }}
        />
        <SplashIntro />
        <PwaRegister />
        <div className="mx-auto max-w-sm px-5 pb-10">{children}</div>
      </body>
    </html>
  );
}
