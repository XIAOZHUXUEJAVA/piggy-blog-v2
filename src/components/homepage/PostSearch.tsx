'use client';

import { useMemo, type ReactNode } from 'react';
import {
  KBarAnimator,
  KBarPortal,
  KBarPositioner,
  KBarProvider,
  KBarResults,
  KBarSearch,
  useMatches,
  type Action,
} from 'kbar';
import { useFormatter } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import type { PostSummary } from '@/data/published-content';

const emptyClassName =
  'block border-t border-gray-100 px-4 py-8 text-center text-gray-400 dark:border-gray-800 dark:text-gray-600';

function SearchResults() {
  const { results } = useMatches();
  if (!results.length) return <div className={emptyClassName}>No results for your search...</div>;

  return (
    <KBarResults
      items={results}
      onRender={({ item, active }) =>
        typeof item === 'string' ? (
          <div className="pt-3">
            <div className="block border-t border-gray-100 px-4 pb-2 pt-6 text-xs font-semibold uppercase text-primary-600 dark:border-gray-800">
              {item}
            </div>
          </div>
        ) : (
          <div
            className={'flex cursor-pointer justify-between px-4 py-2 ' +
              (active ? 'bg-primary-600 text-gray-100' : 'bg-transparent text-gray-700 dark:text-gray-100')}
          >
            <div>
              <div className={'text-xs ' + (active ? 'text-gray-200' : 'text-gray-400')}>{item.subtitle}</div>
              <div>{item.name}</div>
            </div>
          </div>
        )
      }
    />
  );
}

export default function PostSearch({ children, posts }: { children: ReactNode; posts: PostSummary[] }) {
  const router = useRouter();
  const format = useFormatter();
  const actions = useMemo<Action[]>(
    () =>
      posts.map((post) => ({
        id: post.slug,
        name: post.title,
        keywords: post.summary || '',
        section: 'Content',
        subtitle: format.dateTime(new Date(post.date), { dateStyle: 'long', timeZone: 'UTC' }),
        perform: () => router.push('/blog/' + post.slug),
      })),
    [format, posts, router]
  );

  return (
    <KBarProvider actions={actions}>
      {children}
      <KBarPortal>
        <KBarPositioner className="z-50 bg-gray-300/50 p-4 backdrop-blur-sm backdrop-filter dark:bg-black/50">
          <KBarAnimator className="w-full max-w-xl">
            <div className="overflow-hidden rounded-2xl border border-gray-100 bg-gray-50 dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center gap-4 p-4">
                <span className="block w-5">
                  <svg
                    className="text-gray-400 dark:text-gray-300"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </span>
                <KBarSearch className="h-8 w-full bg-transparent text-gray-600 placeholder-gray-400 focus:outline-hidden dark:text-gray-200 dark:placeholder-gray-500" />
                <kbd className="inline-block rounded-sm border border-gray-400 px-1.5 align-middle text-xs font-medium leading-4 tracking-wide whitespace-nowrap text-gray-400">
                  ESC
                </kbd>
              </div>
              <SearchResults />
            </div>
          </KBarAnimator>
        </KBarPositioner>
      </KBarPortal>
    </KBarProvider>
  );
}
