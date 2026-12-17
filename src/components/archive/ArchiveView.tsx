'use client';

import { type ReactNode, useMemo, useState } from 'react';
import { Tab, TabGroup, TabList, TabPanel, TabPanels } from '@headlessui/react';
import { ChevronDown, Search, X } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import type { PostSummary } from '@/data/published-content';
import { tagSlugs } from '@/utils/article-paths';

import PageHeader from '@/components/ui/PageHeader';
import { ArchiveFilterContext, type ArchiveFilterValue } from './ArchiveFilterContext';
import ArchiveFileTree from './ArchiveFileTree';
import { groupPostsByYear } from './group-posts-by-year';

const FolderFloat = dynamic(() => import('./FolderFloat'));

const TAG_CATEGORIES = [
  { key: 'life', tags: ['think', 'tip'] },
  { key: 'development', tags: ['algorithm', 'database', 'go', 'golang', 'java', 'js', 'maven', 'node', 'react'] },
  { key: 'systems', tags: ['centos', 'deploy', 'docker', 'linux', 'ssh', 'windows', 'wsl2'] },
  { key: 'tools', tags: ['cursor', 'git', 'idea', 'vim', 'vscode'] },
  { key: 'ai', tags: ['ai', 'gemini'] },
] as const;

const categoryByTag = new Map<string, (typeof TAG_CATEGORIES)[number]['key']>(
  TAG_CATEGORIES.flatMap(({ key, tags }) => tags.map((tag) => [tag, key] as const))
);

interface ArchiveViewProps {
  posts: PostSummary[];
  sidebar?: ReactNode;
}

function getTagCounts(posts: PostSummary[]) {
  const counts = new Map<string, number>();

  posts.forEach((post) => {
    const tags = tagSlugs(post.tags);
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
  const [openCategory, setOpenCategory] = useState<string | null>(null);

  const tagCounts = useMemo(() => getTagCounts(posts), [posts]);
  const categoryTagCounts = useMemo(
    () =>
      [...TAG_CATEGORIES.map(({ key }) => key), 'other' as const]
        .map((key) => ({ key, tags: tagCounts.filter(([tag]) => (categoryByTag.get(tag) ?? 'other') === key) }))
        .filter(({ tags }) => tags.length > 0),
    [tagCounts]
  );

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
      const postTags = selectedTags.length ? tagSlugs(post.tags) : [];
      const matchesTags = selectedTags.every((tag) => postTags.includes(tag));
      const matchesMonth = !selectedMonth || getMonthKey(post.date) === selectedMonth;

      return matchesSearch && matchesTags && matchesMonth;
    });
  }, [posts, searchValue, selectedTags, selectedMonth]);

  const yearGroups = useMemo(() => groupPostsByYear(filteredPosts), [filteredPosts]);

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
        <section className="border-b border-gray-200 py-5" aria-label={t('filterTags')}>
          <TabGroup defaultIndex={1} onChange={() => setOpenCategory(null)}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <TabList className="flex w-fit shrink-0 gap-1 rounded-lg bg-paper-inset p-1" aria-label={t('filterTags')}>
                {(['filterByTagTab', 'filterByCategoryTab'] as const).map((label) => (
                  <Tab
                    key={label}
                    className="cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium text-paper-muted outline-paper-accent transition-colors hover:text-paper-ink data-selected:bg-paper-solid data-selected:text-paper-ink data-selected:shadow-sm"
                  >
                    {t(label)}
                  </Tab>
                ))}
              </TabList>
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

            <TabPanels>
              <TabPanel className="flex flex-wrap items-center gap-2">
                {visibleTagCounts.map(([tag, count]) => (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={selectedTags.includes(tag)}
                    onClick={() => toggleTag(tag)}
                    className="paper-tag min-h-8 cursor-pointer"
                  >
                    <span>{tag}</span>
                    <span className="text-xs opacity-70">{count}</span>
                  </button>
                ))}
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
              </TabPanel>

              <TabPanel>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.75rem),1fr))] items-end gap-3 pb-2">
                  {categoryTagCounts.map(({ key, tags }) => (
                    <FolderFloat
                      key={key}
                      label={t(`tagCategory.${key}`)}
                      sublabel={t('categoryTagCount', { count: tags.length })}
                      items={tags.map(([tag]) => ({ label: tag, value: tag, pressed: selectedTags.includes(tag) }))}
                      trigger="click"
                      open={openCategory === key}
                      onOpenChange={(open) => setOpenCategory(open ? key : null)}
                      closeOnSelect={false}
                      physics={false}
                      reserveSpace
                      constrainItemsToParent
                      width={116}
                      height={76}
                      radius={10}
                      spread={190}
                      lift={42}
                      tilt={5}
                      openDuration={400}
                      stagger={24}
                      onSelect={toggleTag}
                      className="archive-tag-folder justify-self-center"
                      folderColor="color-mix(in srgb, var(--paper-accent) 32%, var(--paper-solid))"
                      frontColor="color-mix(in srgb, var(--paper-accent) 15%, var(--paper-solid))"
                      paperColor="var(--paper-solid)"
                      itemColor="var(--paper-solid)"
                      itemTextColor="var(--paper-ink)"
                      labelColor="var(--paper-ink)"
                    />
                  ))}
                </div>
                {selectedTags.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {selectedTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        aria-label={t('removeTagFilter', { tag })}
                        aria-pressed="true"
                        onClick={() => toggleTag(tag)}
                        className="paper-tag min-h-8 cursor-pointer"
                      >
                        <span>{tag}</span>
                        <X size={14} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
              </TabPanel>
            </TabPanels>
          </TabGroup>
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

