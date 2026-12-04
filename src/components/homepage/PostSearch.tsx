'use client';

import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import {
  KBarAnimator,
  KBarPortal,
  KBarPositioner,
  KBarProvider,
  KBarResults,
  KBarSearch,
  useKBar,
  useMatches,
  VisualState,
  type Action,
} from 'kbar';
import { ChevronRight, Terminal, X } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import type { PostSummary } from '@/data/published-content';
import styles from './PostSearch.module.css';

const searchOptions = { disableScrollbarManagement: true };

function SearchPanel() {
  const t = useTranslations('PostSearch');
  const { query } = useKBar();
  const { results } = useMatches();
  const count = results.filter((item) => typeof item !== 'string').length;
  const panelRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    const viewport = window.visualViewport;
    if (!panel || !viewport) return;

    // Virtual keyboards can shrink the visible viewport without changing CSS viewport units.
    const updateHeight = () => panel.style.setProperty('--search-height', `${viewport.height}px`);
    updateHeight();
    viewport.addEventListener('resize', updateHeight);
    return () => viewport.removeEventListener('resize', updateHeight);
  }, []);

  return (
    <div ref={panelRef} role="dialog" aria-modal="true" aria-label={t('title')} className={styles.panel}>
      <div className={styles.titleBar}>
        <div className={styles.heading}>
          <Terminal size={16} aria-hidden="true" />
          <span>{t('title')}</span>
        </div>
        <button
          type="button"
          className={styles.close}
          aria-label={t('close')}
          aria-keyshortcuts="Escape"
          tabIndex={-1}
          onClick={() => query.setVisualState(VisualState.animatingOut)}
        >
          <kbd aria-hidden="true" className={styles.keyboard}>
            Esc
          </kbd>
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <div className={styles.searchBar}>
        <div className={styles.prompt}>
          <span className={styles.path} aria-hidden="true">
            ~/blog $
          </span>
          <KBarSearch
            aria-label={t('title')}
            className={styles.input}
            defaultPlaceholder={t('placeholder')}
            enterKeyHint="go"
            onKeyDown={(event) => {
              // The search field is the dialog's only tab stop. Escape returns focus to the page.
              if (event.key === 'Tab') event.preventDefault();
            }}
          />
        </div>
      </div>
      <div className={styles.results}>
        {count === 0 && <div className={styles.empty}>{t('empty')}</div>}
        <KBarResults
          items={results}
          onRender={({ item, active }) =>
            typeof item === 'string' ? (
              <div className={styles.columns} aria-hidden="true">
                <span>{item}</span>
                <span className={styles.dateHeading}>{t('date')}</span>
              </div>
            ) : (
              <div className={styles.result} data-active={active}>
                <ChevronRight size={15} className={styles.marker} aria-hidden="true" />
                <span className={styles.resultTitle}>{item.name}</span>
                <span className={styles.date}>{item.subtitle}</span>
              </div>
            )
          }
        />
      </div>
      <footer className={styles.footer}>
        <div className={styles.keyboard} aria-hidden="true">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> {t('select')}
          </span>
          <span>
            <kbd>↵</kbd> {t('open')}
          </span>
        </div>
        <span className={styles.count} role="status">
          {t('count', { count })}
        </span>
      </footer>
    </div>
  );
}

export default function PostSearch({ children, posts }: { children: ReactNode; posts: PostSummary[] }) {
  const router = useRouter();
  const format = useFormatter();
  const section = useTranslations('PostSearch')('articles');
  const actions = useMemo<Action[]>(
    () =>
      posts.map((post) => ({
        id: post.slug,
        name: post.title,
        keywords: post.summary || '',
        section,
        subtitle: format.dateTime(new Date(post.date), { dateStyle: 'long', timeZone: 'UTC' }),
        perform: () => router.push('/blog/' + post.slug),
      })),
    [format, posts, router, section]
  );

  return (
    <KBarProvider actions={actions} options={searchOptions}>
      {children}
      <KBarPortal>
        <KBarPositioner
          className={styles.backdrop}
          style={{ padding: 'var(--search-top) var(--search-gutter) var(--search-gutter)' }}
        >
          <KBarAnimator className={styles.frame}>
            <SearchPanel />
          </KBarAnimator>
        </KBarPositioner>
      </KBarPortal>
    </KBarProvider>
  );
}
