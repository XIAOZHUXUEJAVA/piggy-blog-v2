'use client';

import { type ReactNode, useMemo, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { PostSummary } from '@/data/published-content';
import { slug as slugify } from 'github-slugger';

import PageHeader from '@/components/ui/PageHeader';
import { ArchiveFilterContext, type ArchiveFilterValue } from './ArchiveFilterContext';
import ArchiveFileTree from './ArchiveFileTree';

interface ArchiveViewProps {
  posts: PostSummary[];
  sidebar?: ReactNode;
}

interface YearGroup {
  year: number;
  posts: PostSummary[];
}

function getTagCounts(posts: PostSummary[]) {
  const counts = new Map<string, number>();

  posts.forEach((post) => {
    const tags = new Set((post.tags ?? []).map((tag) => slugify(tag)));
    tags.forEach((tag) => counts.set(tag, (counts.get(tag) ?? 0) + 1));
  });

  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function getMonthKey(date: string) {
  const value = new Date(date);
  return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, '0')}`;
}

export default function ArchiveView({ posts, sidebar }: ArchiveViewProps) {
  const t = useTranslations('Blog');
  const [searchValue, setSearchValue] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [showAllTags, setShowAllTags] = useState(false);

  const tagCounts = useMemo(() => getTagCounts(posts), [posts]);
  const visibleTagCounts = useMemo(() => {
    if (showAllTags) return tagCounts;

    const commonTags = tagCounts.slice(0, 8);
    const selectedTagsNotInCommon = tagCounts.filter(
      ([tag]) => selectedTags.includes(tag) && !commonTags.some(([commonTag]) => commonTag === tag)
    );

    return [...commonTags, ...selectedTagsNotInCommon];
  }, [selectedTags, showAllTags, tagCounts]);

  const filteredPosts = useMemo(() => {
    const query = searchValue.trim().toLowerCase();

    return posts.filter((post) => {
      const content = [post.title, post.summary ?? '', ...(post.tags ?? [])].join(' ').toLowerCase();
      const matchesSearch = !query || content.includes(query);
      const matchesTags = selectedTags.every((tag) => post.tags?.some((postTag) => slugify(postTag) === tag));
      const matchesMonth = !selectedMonth || getMonthKey(post.date) === selectedMonth;

      return matchesSearch && matchesTags && matchesMonth;
    });
  }, [posts, searchValue, selectedTags, selectedMonth]);

  const yearGroups = useMemo(() => {
    const groups = new Map<number, PostSummary[]>();

    filteredPosts.forEach((post) => {
      const year = new Date(post.date).getUTCFullYear();
      const group = groups.get(year) ?? [];
      group.push(post);
      groups.set(year, group);
    });

    return [...groups.entries()]
      .sort(([first], [second]) => second - first)
      .map(([year, groupedPosts]) => ({ year, posts: groupedPosts }) satisfies YearGroup);
  }, [filteredPosts]);

  const toggleTag = (tag: string) => {
    setSelectedTags((current) => (current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]));
  };

  const clearFilters = () => {
    setSearchValue('');
    setSelectedTags([]);
    setSelectedMonth(null);
  };

  const hasFilters = searchValue.trim().length > 0 || selectedTags.length > 0 || selectedMonth !== null;

  const archiveFilter = useMemo<ArchiveFilterValue>(() => {
    const toggleMonth = (month: string) => {
      const next = selectedMonth === month ? null : month;
      setSelectedMonth(next);

      if (next && window.matchMedia('(max-width: 1023px)').matches) {
        requestAnimationFrame(() => {
          document.getElementById('archive-list')?.scrollIntoView({
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
            block: 'start',
          });
        });
      }
    };

    return { activeMonth: selectedMonth, toggleMonth };
  }, [selectedMonth]);

  return (
    <div className="archive-page">
      <PageHeader className="border-b border-gray-200 pb-6" path="~/archive" title={t('title')}>
        <label className="relative block w-full">
          <span className="sr-only">{t('searchLabel')}</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
            aria-hidden="true"
          />
          <input
            aria-label={t('searchLabel')}
            type="search"
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            placeholder={t('searchPlaceholder')}
            className="form-input h-10 w-full rounded-lg border border-paper-line bg-paper-solid pl-9 pr-3 text-sm text-paper-ink transition placeholder:text-paper-muted focus:border-paper-accent"
          />
        </label>
      </PageHeader>
      <div className="archive-shell p-4 sm:p-7 lg:p-9">
        <section className="border-b border-gray-200 py-5" aria-labelledby="archive-tags-heading">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 id="archive-tags-heading" className="text-sm font-semibold text-gray-800">
                {t('filterTags')}
              </h2>
              <span className="text-xs text-gray-400">{tagCounts.length}</span>
            </div>
            <div className="flex shrink-0 items-center gap-3 text-sm text-gray-500">
              {selectedMonth && (
                <button
                  type="button"
                  onClick={() => setSelectedMonth(null)}
                  title={t('clearMonth')}
                  className="inline-flex cursor-pointer items-center gap-1 text-gray-700 underline decoration-gray-300 underline-offset-4 transition hover:text-gray-950"
                >
                  {selectedMonth.replace('-', '.')}
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only">{t('clearMonth')}</span>
                </button>
              )}
              <span>{t('articleCount', { count: filteredPosts.length })}</span>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex cursor-pointer items-center gap-1 text-gray-700 underline decoration-gray-300 underline-offset-4 transition hover:text-gray-950"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('clearFilters')}
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {visibleTagCounts.map(([tag, count]) => {
              const active = selectedTags.includes(tag);

              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleTag(tag)}
                  className="paper-tag min-h-8 cursor-pointer"
                >
                  <span>{tag}</span>
                  <span className="text-xs opacity-70">{count}</span>
                </button>
              );
            })}
            {tagCounts.length > 8 && (
              <button
                type="button"
                aria-expanded={showAllTags}
                onClick={() => setShowAllTags((current) => !current)}
                className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md px-2 text-sm font-medium text-paper-accent transition-colors hover:bg-paper-inset"
              >
                {showAllTags ? t('showFewerTags') : t('showMoreTags', { count: tagCounts.length - 8 })}
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${showAllTags ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
        </section>

        <div className={sidebar ? 'grid items-start gap-8 pt-7 lg:grid-cols-[minmax(0,1fr)_20rem]' : 'pt-7'}>
          <section id="archive-list" className="min-w-0 scroll-mt-4" aria-label={t('archiveLabel')}>
            {yearGroups.length === 0 ? (
              <div className="border-y border-dashed border-gray-300 py-16 text-center">
                <p className="text-gray-500">{t('noPostsFound')}</p>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-3 cursor-pointer text-sm font-medium text-paper-accent underline underline-offset-4 hover:text-paper-accent-hover"
                  >
                    {t('clearFilters')}
                  </button>
                )}
              </div>
            ) : (
              <ArchiveFileTree
                key={JSON.stringify([searchValue, selectedTags, selectedMonth])}
                path="~/blog"
                groups={yearGroups}
              />
            )}
          </section>
          <ArchiveFilterContext value={archiveFilter}>{sidebar}</ArchiveFilterContext>
        </div>
      </div>
    </div>
  );
}
