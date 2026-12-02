import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import ArchiveView from '@/components/archive/ArchiveView';
import WritingArchive from '@/components/archive/WritingArchive';
import { posts } from '@/data/published-content';
import siteMetadata from '@/data/siteMetadata';
import { routing } from '@/i18n/routing';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'Blog' });
  const title = t('title');
  const description = t('description');
  const url = locale === 'zh' ? '/archive' : '/en/archive';

  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: { 'zh-CN': '/archive', en: '/en/archive' },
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
  };
}

export default async function ArchivePage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return <ArchiveView posts={posts} sidebar={posts.length > 0 && <WritingArchive posts={posts} />} />;
}
