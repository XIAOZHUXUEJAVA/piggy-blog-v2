'use client';

import { useMemo, useState } from 'react';
import { ChevronRight, FileText, Folder, FolderOpen, Search } from 'lucide-react';
import treeStyles from '@/components/archive/ArchiveFileTree.module.css';
import type { RepositoryArticle } from '@/data/admin-article';
import styles from './Admin.module.css';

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
                  <span className={styles.draftBadge}>{isDraft ? '草稿' : '状态未知'}</span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </>
  );
}

const filters = [
  { value: 'all', label: '全部' },
  { value: 'published', label: '已发布' },
  { value: 'draft', label: '草稿' },
] as const;

export default function RepositoryFileTree({ articles, error, ...actions }: Props) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<(typeof filters)[number]['value']>('all');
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
      <h2 id="repository-heading">仓库文章</h2>
      {articles && (
        <div className={styles.repositoryFilters} role="group" aria-label="按文章状态筛选">
          {filters.map(({ value, label }) => (
            <button key={value} type="button" className="paper-tag" aria-pressed={filter === value}
              onClick={() => setFilter(value)}>
              {label}
            </button>
          ))}
        </div>
      )}
      {articles && articles.length > 0 && (
        <label className={styles.repositorySearch}>
          <span className="sr-only">搜索仓库文章</span>
          <Search size={15} aria-hidden="true" />
          <input
            className={styles.control}
            type="search"
            placeholder="搜索标题或文件名"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
      )}
      {error && <p role="alert" className={styles.notice}>{error}</p>}
      {hasArticles ? (
        <div className={`${treeStyles.tree} ${styles.repositoryList}`}>
          <p className={treeStyles.root}>~/blog</p>
          <ul key={filter + ':' + query} className={treeStyles.branches}>
            <TreeEntries directory={directory} {...actions} />
          </ul>
        </div>
      ) : !error && (
        <p role="status" className={styles.repositoryMessage}>
          {articles === null ? '正在读取仓库文章…' : query || filter !== 'all' ? '没有匹配的文章。' : '仓库里还没有文章。'}
        </p>
      )}
    </aside>
  );
}
