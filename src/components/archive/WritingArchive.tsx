'use client';

import { Fragment, useState } from 'react';
import { useFormatter, useTranslations } from 'next-intl';
import type { PostSummary } from '@/data/published-content';
import Link from '@/components/ui/Link';
import { TypingAnimation } from '@/components/ui/typing-animation';
import { usePageView } from '@/hooks/use-page-view';
import { useArchiveFilter } from './ArchiveFilterContext';
import RandomArchivePost from './RandomArchivePost';
import styles from './WritingArchive.module.css';

const months = Array.from({ length: 12 }, (_, index) => index);

export default function WritingArchive({ posts }: { posts: PostSummary[] }) {
  const t = useTranslations('WritingArchive');
  const tPost = useTranslations('Post');
  const format = useFormatter();
  const { activeMonth, toggleMonth } = useArchiveFilter();
  const [calendarReady, setCalendarReady] = useState(false);
  const [totalsReady, setTotalsReady] = useState(false);
  const siteViews = usePageView('/api/site-views?path=%2Farchive');
  if (!posts.length) return null;

  const mostViewed = siteViews?.mostViewed;
  const mostViewedPost = posts.find(({ slug }) => slug === mostViewed?.slug);

  // The archive supplies all published posts in descending publication order.
  const firstYear = new Date(posts[posts.length - 1].date).getUTCFullYear();
  const lastYear = new Date(posts[0].date).getUTCFullYear();
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => ({
    year: lastYear - i,
    counts: months.map(() => 0),
    total: 0,
  }));
  let totalWords = 0;
  let longest = posts[0];
  let peak = 0;

  for (const post of posts) {
    const date = new Date(post.date);
    const row = years[lastYear - date.getUTCFullYear()];
    const count = ++row.counts[date.getUTCMonth()];
    row.total++;
    peak = Math.max(peak, count);
    totalWords += post.wordCount;
    if (post.wordCount > longest.wordCount) longest = post;
  }
  const peakMonths = years.flatMap(({ year, counts }) =>
    counts.flatMap((count, month) => {
      if (count !== peak) return [];

      const padded = String(month + 1).padStart(2, '0');
      return [{ key: `${year}-${padded}`, year, month, display: `${year}.${padded}` }];
    })
  );

  return (
    <aside className={styles.panel} aria-labelledby="writing-archive-title">
      <header className={styles.heading}>
        <h2 id="writing-archive-title">{t('title')}</h2>
        <span>{t('since', { year: String(firstYear) })}</span>
      </header>
      <table className={styles.heatmap}>
        <caption>
          <span className="sr-only">{t('activity')}</span>
          <code className={styles.command} aria-hidden="true">
            <span>$ </span>
            <TypingAnimation duration={60} delay={250} onComplete={() => setCalendarReady(true)}>
              {`git log --since=${firstYear} | cal --head`}
            </TypingAnimation>
          </code>
        </caption>
        <thead className={styles.commandOutput} data-ready={calendarReady} aria-hidden={!calendarReady}>
          <tr>
            <th scope="col">
              <span className="sr-only">{t('year')}</span>
            </th>
            {months.map((month) => (
              <th key={month} scope="col">
                {month + 1}
              </th>
            ))}
            <th scope="col">{t('sum')}</th>
          </tr>
        </thead>
        <tbody className={styles.commandOutput} data-ready={calendarReady} aria-hidden={!calendarReady}>
          {years.map(({ year, counts, total }) => (
            <tr key={year}>
              <th scope="row">{year}</th>
              {counts.map((count, month) => {
                const key = `${year}-${String(month + 1).padStart(2, '0')}`;
                const monthLabel = format.dateTime(new Date(Date.UTC(year, month, 1)), {
                  year: 'numeric',
                  month: 'long',
                  timeZone: 'UTC',
                });
                const active = activeMonth === key;

                return (
                  <td key={month} title={t('monthCount', { month: monthLabel, count })}>
                    {count ? (
                      <button
                        type="button"
                        className={styles.cellButton}
                        aria-pressed={active}
                        aria-label={t('filterByMonth', { month: monthLabel, count })}
                        onClick={() => toggleMonth(key)}
                      >
                        <span className={styles.cell} data-level={Math.min(count, 3)} data-active={active}>
                          <span className={styles.cellNumber}>{count}</span>
                        </span>
                      </button>
                    ) : (
                      <span className={styles.cell} data-level={0}>
                        <span className="sr-only">0</span>
                      </span>
                    )}
                  </td>
                );
              })}
              <td className={styles.yearTotal}>{total}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <code className={styles.command}>
        <span>$ </span>
        <TypingAnimation duration={60} delay={250} onComplete={() => setTotalsReady(true)}>
          {'wc -w ~/blog/*.md'}
        </TypingAnimation>
      </code>
      <div className={styles.commandOutput} data-ready={totalsReady} aria-hidden={!totalsReady}>
        <dl className={styles.totals}>
          <div>
            <dt>{t('articles')}</dt>
            <dd>{format.number(posts.length)}</dd>
          </div>
          <div>
            <dt>{t('words')}</dt>
            <dd>≈{format.number(totalWords)}</dd>
          </div>
          <div>
            <dt>{t('average')}</dt>
            <dd>≈{format.number(Math.round(totalWords / posts.length))}</dd>
          </div>
          {siteViews?.total !== undefined && siteViews.today !== undefined && siteViews.month !== undefined && (
            <>
              <div>
                <dt>{t('totalViews')}</dt>
                <dd>{format.number(siteViews.total)}</dd>
              </div>
              <div>
                <dt>{t('todayViews')}</dt>
                <dd>{format.number(siteViews.today)}</dd>
              </div>
              <div>
                <dt>{t('monthViews')}</dt>
                <dd>{format.number(siteViews.month)}</dd>
              </div>
            </>
          )}
        </dl>
        <dl className={styles.records}>
          <div>
            <dt>{t('peak')}</dt>
            <dd>
              {peakMonths.map(({ key, year, month, display }, index) => {
                const active = activeMonth === key;
                const monthLabel = format.dateTime(new Date(Date.UTC(year, month, 1)), {
                  year: 'numeric',
                  month: 'long',
                  timeZone: 'UTC',
                });

                return (
                  <Fragment key={key}>
                    {index > 0 && ' · '}
                    <button
                      type="button"
                      className={styles.monthLink}
                      aria-pressed={active}
                      aria-label={t('filterByMonth', { month: monthLabel, count: peak })}
                      onClick={() => toggleMonth(key)}
                    >
                      {display}
                    </button>
                  </Fragment>
                );
              })}
              <small>{t('perMonth', { count: peak })}</small>
            </dd>
          </div>
          <div>
            <dt>{t('longest')}</dt>
            <dd>
              <Link href={`/blog/${longest.slug}`}>{longest.title}</Link>
              <small>{t('approxWords', { count: longest.wordCount })}</small>
            </dd>
          </div>
          {mostViewed && mostViewedPost && (
            <div>
              <dt>{t('mostViewed')}</dt>
              <dd>
                <Link href={`/blog/${mostViewedPost.slug.split('/').map(encodeURIComponent).join('/')}`}>
                  {mostViewedPost.title}
                </Link>
                <small>{tPost('viewCount', { count: mostViewed.views })}</small>
              </dd>
            </div>
          )}
        </dl>
      </div>
      <RandomArchivePost posts={posts.map(({ slug, title, date }) => ({ slug, title, date }))} />
    </aside>
  );
}
