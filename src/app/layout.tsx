import type { Metadata, Viewport } from 'next';
import { Inter, Cormorant_Garamond } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import { ToastProvider } from '@/components/ToastProvider';
import { AudioProvider } from '@/components/AudioProvider';
import AppShell from '@/components/AppShell';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'The Bride Online Radio — In His Presence',
    template: '%s · The Bride Online Radio',
  },
  description:
    'A contemporary Christian digital radio and ministry platform. Stream In His Presence live, read the 66-book Bible, reflect with PHOS, and connect with the community.',
  applicationName: 'The Bride Online Radio',
  icons: { icon: '/icon.svg' },
  appleWebApp: {
    capable: true,
    title: 'The Bride Radio',
    statusBarStyle: 'black-translucent',
  },
};

export const viewport: Viewport = {
  themeColor: '#0B0B0A',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${cormorant.variable}`} suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <ToastProvider>
            <AudioProvider>
              <AppShell>{children}</AppShell>
            </AudioProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
