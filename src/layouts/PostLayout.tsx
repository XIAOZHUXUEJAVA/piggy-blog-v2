import type { ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import type { Article, AuthorSummary } from '@/data/published-content';
import { ArrowLeft, ArrowRight, CalendarDays, Clock3, Code2 } from 'lucide-react';
import { slug as slugify } from 'github-slugger';

import siteMetadata from '@/data/siteMetadata';
import Link from '@/components/ui/Link';
import Image from '@/components/ui/Image';
import ReadingProgress from '@/components/ReadingProgress';
import ArticleToc, { type ArticleHeading } from '@/components/blog/ArticleToc';
import { ArticleReadingProvider } from '@/components/blog/ArticleReadingProvider';
import ArticleViewCount from '@/components/blog/ArticleViewCount';
import ArticleComments from '@/components/blog/ArticleComments';
import { tagPath } from '@/utils/article-paths';
import styles from './PostLayout.module.css';

export interface ArticleLayoutProps {
  content: Article;
  authorDetails: AuthorSummary[];
  headings: ArticleHeading[];
  next?: { href: string; title: string };
  prev?: { href: string; title: string };
  children: ReactNode;
}

export default function PostLayout({ content, authorDetails, headings, next, prev, children }: ArticleLayoutProps) {
  const locale = useLocale();
  const t = useTranslations('Post');
  const { slug, date, title, summary, tags, readingMinutes, lastmod } = content;
  const tagLinks = [...new Map(tags.map((tag) => [slugify(tag), tag]))].filter(([tag]) => tag);
  const updated = (lastmod || date).slice(0, 10);
  const sourcePath = slug.split('/').map(encodeURIComponent).join('/');

  return (
    <ArticleReadingProvider headings={headings} className={styles.shell}>
      <ReadingProgress />
      <div className={styles.back}>
        <nav aria-label={t('backToArchive')} className="mb-6 pt-4">
          <Link
            href="/archive"
            className="inline-flex items-center gap-2 text-sm text-paper-muted transition-colors hover:text-paper-accent"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            {t('backToArchive')}
          </Link>
        </nav>
      </div>
      <div className={styles.grid + (headings.length ? '' : ' ' + styles.withoutToc)}>
        <article className={'paper-reading post-article ' + styles.article} id="article-top">
          <header className="border-b border-paper-line pb-7 sm:pb-8">
            {tagLinks.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-2" aria-label={t('tags')}>
                {tagLinks.map(([tag, label]) => (
                  <Link key={tag} href={tagPath(tag)} className="paper-tag">
                    {label.split(' ').join('-')}
                  </Link>
                ))}
              </div>
            )}
            <h1 className="post-title">{title}</h1>
            {summary && <p className="mt-4 text-sm leading-7 text-paper-muted sm:text-base">{summary}</p>}
            <dl className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs leading-6 text-paper-muted sm:text-sm">
              {authorDetails.length > 0 && (
                <div>
                  <dt className="sr-only">{t('authors')}</dt>
                  <dd className="flex flex-wrap items-center gap-3">
                    {authorDetails.map((author) => (
                      <span key={author.name} className="inline-flex items-center gap-2">
                        {author.avatar && (
                          <Image
                            src={author.avatar}
                            width={24}
                            height={24}
                            alt={t('avatarAlt', { name: author.name })}
                            className="h-6 w-6 rounded-full ring-1 ring-paper-line"
                          />
                        )}
                        {author.twitter ? (
                          <Link href={author.twitter} className="hover:text-paper-accent">
                            {author.name}
                          </Link>
                        ) : (
                          author.name
                        )}
                      </span>
                    ))}
                  </dd>
                </div>
              )}
              <div>
                <dt className="sr-only">{t('publishedOn')}</dt>
                <dd className="flex items-center gap-2">
                  <CalendarDays size={14} aria-hidden="true" />
                  <time dateTime={date}>
                    {new Date(date).toLocaleDateString(locale === 'zh' ? 'zh-CN' : 'en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      timeZone: 'UTC',
                    })}
                  </time>
                </dd>
              </div>
              <div>
                <dt className="sr-only">{t('readingDuration')}</dt>
                <dd className="flex items-center gap-2">
                  <Clock3 size={14} aria-hidden="true" />
                  {t('readingTime', { minutes: Math.ceil(readingMinutes) })}
                </dd>
              </div>
              <ArticleViewCount key={slug} slug={slug} />
            </dl>
          </header>
          {headings.length > 0 && <ArticleToc headings={headings} variant="mobile" />}
          <div
            id="article-start"
            className={'post-prose prose max-w-none py-8 sm:py-10 ' + styles.start}
            data-post-content
          >
            {children}
          </div>

          <ArticleComments key={slug} slug={slug} />

          <footer className="border-t border-paper-line">
            {(prev?.href || next?.href) && (
              <nav className="grid gap-3 py-6 sm:grid-cols-2" aria-label={t('articleNavigation')}>
                {prev?.href && (
                  <Link
                    href={prev.href}
                    aria-label={t('previousPost', { title: prev.title })}
                    className="post-adjacent group"
                  >
                    <span className="inline-flex items-center gap-2 text-xs text-paper-muted">
                      <ArrowLeft size={14} aria-hidden="true" />
                      {t('previousArticle')}
                    </span>
                    <span className="text-sm font-medium leading-6 group-hover:text-paper-accent">{prev.title}</span>
                  </Link>
                )}
                {next?.href && (
                  <Link
                    href={next.href}
                    aria-label={t('nextPost', { title: next.title })}
                    className="post-adjacent group sm:col-start-2 sm:items-end sm:text-right"
                  >
                    <span className="inline-flex items-center gap-2 text-xs text-paper-muted">
                      {t('nextArticle')}
                      <ArrowRight size={14} aria-hidden="true" />
                    </span>
                    <span className="text-sm font-medium leading-6 group-hover:text-paper-accent">{next.title}</span>
                  </Link>
                )}
              </nav>
            )}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-paper-line py-5 text-xs text-paper-muted">
              <Link href="/archive" className="inline-flex items-center gap-2 hover:text-paper-accent">
                <ArrowLeft size={14} aria-hidden="true" />
                {t('backToArchive')}
              </Link>
              <Link
                href={`${siteMetadata.siteRepo}/blob/main/src/content/blog/${sourcePath}.mdx`}
                className="inline-flex items-center gap-2 hover:text-paper-accent"
              >
                <Code2 size={14} aria-hidden="true" />
                {t('viewOnGithub')}
              </Link>
            </div>
          </footer>
        </article>
        {headings.length > 0 && (
          <aside className={styles.sidebar} aria-label={t('articleGuide')}>
            <div className={styles.sticky}>
              <ArticleToc headings={headings} />
              <dl className={styles.meta}>
                {tagLinks.length > 0 && (
                  <div className={styles.metaRow}>
                    <dt>{t('tags')}</dt>
                    <dd>
                      {tagLinks.map(([tag, label]) => (
                        <Link href={tagPath(tag)} key={tag}>
                          #{label}
                        </Link>
                      ))}
                    </dd>
                  </div>
                )}
                <div className={styles.metaRow}>
                  <dt>{t('updatedOn')}</dt>
                  <dd>
                    <time dateTime={updated}>{updated}</time>
                  </dd>
                </div>
              </dl>
            </div>
          </aside>
        )}
      </div>
    </ArticleReadingProvider>
  );
}
