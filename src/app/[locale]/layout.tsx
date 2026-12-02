import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { preload } from 'react-dom';
import '@/css/tailwind.css';
import '@/css/chinese-fonts.css';
import '@/css/paper-theme.css';
import '@/css/paper-palettes.css';
import Header from '@/components/header';
import PostSearch from '@/components/homepage/PostSearch';
import Footer from '@/components/footer';
import BackToTop from '@/components/ui/BackToTop';
import PaperBackground from '@/components/ui/PaperBackground';
import SectionContainer from '@/components/ui/SectionContainer';
import { posts } from '@/data/published-content';
import siteMetadata from '@/data/siteMetadata';
import { routing } from '@/i18n/routing';
import { backgroundInitScript } from '@/utils/paperBackground';
import { defaultPalette, paletteInitScript } from '@/utils/palettes';

const mapleMono = localFont({
  src: [
    { path: '../fonts/maple-mono/maple-mono-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/maple-mono/maple-mono-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/maple-mono/maple-mono-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: '../fonts/maple-mono/maple-mono-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  preload: false,
  fallback: [],
  adjustFontFallback: false,
  variable: '--font-maple-mono',
});

const chineseUiFont = new URL('../fonts/piggy-zh/piggy-zh-ui.woff2', import.meta.url).href;

export const metadata: Metadata = {
  metadataBase: new URL(siteMetadata.siteUrl),
  title: {
    default: siteMetadata.title,
    template: '%s | ' + siteMetadata.title,
  },
  description: siteMetadata.description,
  icons: { icon: '/static/favicons/tennis-racquet.png' },
  manifest: '/static/favicons/site.webmanifest',
  alternates: { types: { 'application/rss+xml': '/feed.xml' } },
};

export const viewport: Viewport = { themeColor: '#fdfdf9' };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  if (locale === 'zh') {
    preload(chineseUiFont, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  }

  return (
    <html
      lang={locale === 'zh' ? 'zh-CN' : 'en'}
      className={mapleMono.variable + ' scroll-smooth'}
      data-scroll-behavior="smooth"
      data-palette={defaultPalette}
      data-paper-background="on"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: paletteInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: backgroundInitScript }} />
      </head>
      <body className="isolate pl-[calc(100vw-100%)] antialiased">
        <PaperBackground />
        <NextIntlClientProvider key={locale} locale={locale}>
          <SectionContainer>
            <PostSearch posts={posts}>
              <Header />
              <main id="main-content" tabIndex={-1} className="mb-auto mt-20 focus:outline-hidden">
                {children}
              </main>
              <Footer />
            </PostSearch>
          </SectionContainer>
          <BackToTop />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
