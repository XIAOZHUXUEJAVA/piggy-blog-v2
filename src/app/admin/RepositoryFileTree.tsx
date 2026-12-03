'use client';

import { useMemo, useState } from 'react';
import { ChevronRight, FileText, Folder, FolderOpen, Search } from 'lucide-react';
import treeStyles from '@/components/archive/ArchiveFileTree.module.css';
import styles from './Admin.module.css';

type Directory = {
  folders: Map<string, Directory>;
  paths: string[];
};

type TreeActions = {
  titles: ReadonlyMap<string, string>;
  activeSlug: string | null;
  busy: boolean;
  onOpen: (slug: string) => void;
};

type Props = TreeActions & {
  paths: string[] | null;
  error: string;
};

function emptyDirectory(): Directory {
  return { folders: new Map(), paths: [] };
}

function articleTree(paths: string[]) {
  const root = emptyDirectory();

  for (const path of paths) {
    let directory = root;
    for (const name of path.split('/').slice(0, -1)) {
      let folder = directory.folders.get(name);
      if (!folder) {
        folder = emptyDirectory();
        directory.folders.set(name, folder);
      }
      directory = folder;
    }
    directory.paths.push(path);
  }

  return root;
}

function TreeEntries({ directory, ...actions }: TreeActions & { directory: Directory }) {
  const { titles, activeSlug, busy, onOpen } = actions;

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
      {directory.paths.map((path) => {
        const filename = path.slice(path.lastIndexOf('/') + 1) + '.mdx';
        return (
          <li key={path} className={treeStyles.file}>
            <button
              type="button"
              className={`${treeStyles.link} ${styles.repositoryFile}`}
              aria-current={path === activeSlug ? 'true' : undefined}
              title={path + '.mdx'}
              disabled={busy}
              onClick={() => onOpen(path)}
            >
              <FileText size={15} className={treeStyles.fileIcon} aria-hidden="true" />
              <span>{titles.get(path) || filename}</span>
            </button>
          </li>
        );
      })}
    </>
  );
}

export default function RepositoryFileTree({ paths, error, ...actions }: Props) {
  const { titles } = actions;
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const directory = useMemo(() => {
    const matching = paths?.filter((path) =>
      !query || (path + '.mdx').toLowerCase().includes(query) || titles.get(path)?.toLowerCase().includes(query)
    ) ?? [];
    return articleTree(matching);
  }, [paths, query, titles]);
  const hasArticles = directory.paths.length > 0 || directory.folders.size > 0;

  return (
    <aside className={`paper-surface ${styles.repository}`} aria-labelledby="repository-heading">
      <h2 id="repository-heading">仓库文章</h2>
      {paths && paths.length > 0 && (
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
          <ul key={query} className={treeStyles.branches}>
            <TreeEntries directory={directory} {...actions} />
          </ul>
        </div>
      ) : !error && (
        <p role="status" className={styles.repositoryMessage}>
          {paths === null ? '正在读取仓库文章…' : query ? '没有匹配的文章。' : '仓库里还没有文章。'}
        </p>
      )}
    </aside>
  );
}
