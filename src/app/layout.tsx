import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { cookies } from 'next/headers';
import { Footer } from '@/components/Footer';
import { MotionShell } from '@/components/MotionShell';
import { Navbar } from '@/components/Navbar';
import { PreferencesProvider } from '@/components/PreferencesProvider';
import { ToastProvider } from '@/components/ToastProvider';
import { getProviderStatus } from '@/lib/catalog';
import './globals.css';

const geistSans = Geist({
  subsets: ['latin'],
  variable: '--font-sans-face',
});

const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-mono-face',
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: {
    default: 'CINETRA — Free Cinema, Series & Anime',
    template: '%s — CINETRA',
  },
  description:
    'Watch free public-domain cinema, classic series, and official 1080p subbed anime directly in your browser, and discover where trending titles stream legally for free.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const initialRegion = cookieStore.get('cinetra_region')?.value || 'US';
  const initialLanguage = cookieStore.get('cinetra_lang')?.value || 'en-US';
  const initialFreeOnly = cookieStore.get('cinetra_free_only')?.value === '1';
  const status = getProviderStatus();

  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body className="min-h-screen bg-canvas text-ink">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-on-accent"
        >
          Skip to main content
        </a>

        <MotionShell>
          <PreferencesProvider
            initialRegion={initialRegion}
            initialLanguage={initialLanguage}
            initialFreeOnly={initialFreeOnly}
          >
            <ToastProvider>
              <Navbar status={status} />
              <main id="main-content" tabIndex={-1} className="min-h-screen outline-none">
                {children}
              </main>
              <Footer />
            </ToastProvider>
          </PreferencesProvider>
        </MotionShell>
      </body>
    </html>
  );
}
