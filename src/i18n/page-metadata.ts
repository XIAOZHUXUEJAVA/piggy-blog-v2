import type { Metadata } from 'next';
import siteMetadata from '@/data/siteMetadata';
import { getPathname } from './navigation';
import type { routing } from './routing';

type Locale = (typeof routing.locales)[number];

export function localizedPageMetadata(title: string, description: string, href: string, locale: Locale): Metadata {
  const url = getPathname({ href, locale });
  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: {
        'zh-CN': getPathname({ href, locale: 'zh' }),
        en: getPathname({ href, locale: 'en' }),
      },
      types: { 'application/rss+xml': '/feed.xml' },
    },
    openGraph: {
      title,
      description,
      url,
      siteName: siteMetadata.title,
      locale: locale === 'zh' ? 'zh_CN' : 'en_US',
      type: 'website',
    },
    twitter: { card: 'summary', title, description },
  };
}
