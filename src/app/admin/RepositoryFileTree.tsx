'use client';

import { useMemo, useState } from 'react';
import { ChevronRight, FileText, Folder, FolderOpen, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import treeStyles from '@/components/archive/ArchiveFileTree.module.css';
import type { RepositoryArticle } from '@/data/admin-article';
import admin from './Admin.module.css';
import editorStyles from './ArticleEditor.module.css';
import styles from './RepositoryFileTree.module.css';

type Directory = {
  folders: Map<string, Directory>;
  articles: RepositoryArticle[];
};

type TreeActions = {
  activeSlug: string | null;
  busy: boolean;
  onOpen: (slug: string) => void;
};

type Props = TreeActions & {
  articles: RepositoryArticle[] | null;
  error: string;
};

function emptyDirectory(): Directory {
  return { folders: new Map(), articles: [] };
}

function articleTree(articles: RepositoryArticle[]) {
  const root = emptyDirectory();

  for (const article of articles) {
    let directory = root;
    for (const name of article.slug.split('/').slice(0, -1)) {
      let folder = directory.folders.get(name);
      if (!folder) {
        folder = emptyDirectory();
        directory.folders.set(name, folder);
      }
      directory = folder;
    }
    directory.articles.push(article);
  }

  return root;
}

function TreeEntries({ directory, ...actions }: TreeActions & { directory: Directory }) {
  const { activeSlug, busy, onOpen } = actions;
  const t = useTranslations('Admin.repository');

  return (
    <>
      {[...directory.folders].map(([name, folder]) => (
        <li key={name + '/'} className={treeStyles.branch}>
          <details open>
            <summary className={`${treeStyles.folder} ${styles.repositoryFolder}`}>
              <Folder size={16} className={treeStyles.closedIcon} aria-hidden="true" />
              <FolderOpen size={16} className={treeStyles.openIcon} aria-hidden="true" />
              <strong>{name}/</strong>
              <ChevronRight size={13} className={treeStyles.chevron} aria-hidden="true" />
            </summary>
            <ul className={treeStyles.files}>
              <TreeEntries directory={folder} {...actions} />
            </ul>
          </details>
        </li>
      ))}
      {directory.articles.map(({ slug, title, isDraft }) => {
        const filename = slug.slice(slug.lastIndexOf('/') + 1) + '.mdx';
        return (
          <li key={slug} className={treeStyles.file}>
            <button
              type="button"
              className={`${treeStyles.link} ${styles.repositoryFile}`}
              aria-current={slug === activeSlug ? 'true' : undefined}
              title={slug + '.mdx'}
              disabled={busy}
              onClick={() => onOpen(slug)}
            >
              <FileText size={15} className={treeStyles.fileIcon} aria-hidden="true" />
              <span>
                {title || filename}
                {isDraft !== false && (
                  <span className={styles.draftBadge}>{t(isDraft ? 'draft' : 'unknown')}</span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </>
  );
}

const filters = ['all', 'published', 'draft'] as const;

export default function RepositoryFileTree({ articles, error, ...actions }: Props) {
  const t = useTranslations('Admin.repository');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<(typeof filters)[number]>('all');
  const query = search.trim().toLowerCase();
  const directory = useMemo(() => {
    const matching = articles?.filter(({ slug, title, isDraft }) =>
      (filter === 'all' || isDraft === (filter === 'draft')) &&
      (!query || (slug + '.mdx').toLowerCase().includes(query) || title.toLowerCase().includes(query))
    ) ?? [];
    return articleTree(matching);
  }, [articles, filter, query]);
  const hasArticles = directory.articles.length > 0 || directory.folders.size > 0;

  return (
    <aside className={`paper-surface ${styles.repository}`} aria-labelledby="repository-heading">
      <h2 id="repository-heading">{t('title')}</h2>
      {articles && (
        <div className={styles.repositoryFilters} role="group" aria-label={t('filter')}>
          {filters.map((value) => (
            <button key={value} type="button" className="paper-tag" aria-pressed={filter === value}
              onClick={() => setFilter(value)}>
              {t(value)}
            </button>
          ))}
        </div>
      )}
      {articles && articles.length > 0 && (
        <label className={styles.repositorySearch}>
          <span className="sr-only">{t('search')}</span>
          <Search size={15} aria-hidden="true" />
          <input
            className={editorStyles.control}
            type="search"
            placeholder={t('placeholder')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
      )}
      {error && <p role="alert" className={admin.notice}>{error}</p>}
      {hasArticles ? (
        <div className={`${treeStyles.tree} ${styles.repositoryList}`}>
          <p className={treeStyles.root}>~/blog</p>
          <ul key={filter + ':' + query} className={treeStyles.branches}>
            <TreeEntries directory={directory} {...actions} />
          </ul>
        </div>
      ) : !error && (
        <p role="status" className={styles.repositoryMessage}>
          {t(articles === null ? 'loading' : query || filter !== 'all' ? 'noMatches' : 'empty')}
        </p>
      )}
    </aside>
  );
}
