import { ArrowLeft, Rss } from 'lucide-react';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import ArchiveFileTree from '@/components/archive/ArchiveFileTree';
import { groupPostsByYear } from '@/components/archive/group-posts-by-year';
import Link from '@/components/ui/Link';
import PageHeader from '@/components/ui/PageHeader';
import { getTagStaticParams, taggedPosts } from '@/data/tagged-posts';
import { localizedPageMetadata } from '@/i18n/page-metadata';
import { routing } from '@/i18n/routing';
import { tagFeedPath, tagPath } from '@/utils/article-paths';

type Props = { params: Promise<{ locale: string; tag: string }> };

// The page content depends on the validated tag, including whether it exists.
export const instant = false;

export function generateStaticParams() {
  return getTagStaticParams();
}

async function resolveTag(params: Props['params']) {
  const { locale, tag } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const posts = taggedPosts.get(tag);
  if (!posts) notFound();
  return { locale, tag, posts };
}

export async function generateMetadata({ params }: Props) {
  const { locale, tag } = await resolveTag(params);
  const t = await getTranslations({ locale, namespace: 'Blog' });
  const metadata = localizedPageMetadata(t('tagTitle', { tag }), t('tagDescription', { tag }), tagPath(tag), locale);
  return {
    ...metadata,
    alternates: { ...metadata.alternates, types: { 'application/rss+xml': tagFeedPath(tag) } },
  };
}

export default async function TagPage({ params }: Props) {
  const { locale, tag, posts } = await resolveTag(params);
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Blog' });
  const path = `~/tags/${tag}`;

  return (
    <div className="archive-page">
      <PageHeader path={path} title={t('tagTitle', { tag })} />
      <div className="archive-shell p-4 sm:p-7 lg:p-9">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-paper-line pb-4 text-sm text-paper-muted">
          <Link href="/archive" className="inline-flex items-center gap-1.5 hover:text-paper-accent">
            <ArrowLeft size={15} aria-hidden="true" />
            {t('backToArchive')}
          </Link>
          <div className="flex items-center gap-4">
            <span>{t('articleCount', { count: posts.length })}</span>
            <a href={tagFeedPath(tag)} className="inline-flex items-center gap-1.5 hover:text-paper-accent" aria-label={t('tagRss', { tag })}>
              <Rss size={15} aria-hidden="true" />
              RSS
            </a>
          </div>
        </div>
        <div className="pt-5">
          <ArchiveFileTree path="~/blog" groups={groupPostsByYear(posts)} />
        </div>
      </div>
    </div>
  );
}
