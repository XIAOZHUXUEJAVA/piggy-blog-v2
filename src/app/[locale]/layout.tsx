import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import Header from '@/components/header';
import PostSearch from '@/components/homepage/PostSearch';
import SitePageView from '@/components/SitePageView';
import Footer from '@/components/footer';
import BackToTop from '@/components/ui/BackToTop';
import SectionContainer from '@/components/ui/SectionContainer';
import { posts } from '@/data/published-content';
import siteMetadata from '@/data/siteMetadata';
import { siteViewPages } from '@/data/site-views';
import { routing } from '@/i18n/routing';
import PaperDocument from '../PaperDocument';

// When present, the writing archive records its view while fetching the totals.
const trackedPaths = siteViewPages.filter((path) => path !== '/archive' || !posts.length);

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

  return (
    <PaperDocument lang={locale === 'zh' ? 'zh-CN' : 'en'}>
      <NextIntlClientProvider key={locale} locale={locale}>
        <Suspense fallback={null}>
          <SitePageView paths={trackedPaths} />
        </Suspense>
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
    </PaperDocument>
  );
}
