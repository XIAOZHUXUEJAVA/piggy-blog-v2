'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Description, Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import { ArrowUpRight, Check, Clock3, Eye, FilePlus, NotebookPen, Pencil, Send, Upload } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { articleSizeLimit, type ArticleDraft, type ArticlePublication } from '@/data/admin-article';
import RepositoryFileTree from './RepositoryFileTree';
import styles from './Admin.module.css';

const draftKey = 'piggy-blog-v2:article-draft';
const deploysUrl = 'https://app.netlify.com/projects/xiaozhulzq/deploys';

function emptyDraft(): ArticleDraft {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts();
  const date = ['year', 'month', 'day'].map((type) => parts.find((part) => part.type === type)?.value).join('-');
  return { slug: '', sha: null, title: '', date, tags: '', summary: '', body: '', frontmatter: '' };
}

async function adminRequest<T>(query = '', payload?: object): Promise<T> {
  const response = await fetch('/api/admin/articles' + query, payload ? {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  } : { cache: 'no-store' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || '操作失败，请重试。');
  return data;
}

export default function ArticleEditor({ articleTitles }: { articleTitles: (readonly [string, string])[] }) {
  const [draft, setDraft] = useState(emptyDraft);
  const [baseline, setBaseline] = useState(draft);
  const [titles, setTitles] = useState(() => new Map(articleTitles));
  const [articles, setArticles] = useState<string[] | null>(null);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState<{ label: string; run: () => void } | null>(null);
  const [preview, setPreview] = useState(false);
  const [publication, setPublication] = useState<ArticlePublication | null>(null);
  const [publishedRevision, setPublishedRevision] = useState('');
  const editorRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let active = true;
    const frame = window.requestAnimationFrame(() => {
      try {
        const stored = localStorage.getItem(draftKey);
        if (stored) {
          const restored = JSON.parse(stored) as ArticleDraft;
          const { sha, ...fields } = restored;
          if ((sha === null || typeof sha === 'string') &&
              Object.keys(emptyDraft()).every((field) => field === 'sha' ||
                typeof fields[field as keyof typeof fields] === 'string')) setDraft(restored);
        }
      } catch {
        // The editor also works with browser storage disabled.
      }
    });
    adminRequest<string[]>().then((paths) => {
      if (active) setArticles((current) => current ? mergeArticlePaths(paths, current) : paths);
    }).catch((failure: Error) => {
      if (active) {
        setListError(failure.message);
        setArticles((current) => current ?? []);
      }
    });
    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!publication) return;
    const { slug, revision } = publication;
    const query = '?' + new URLSearchParams({ slug, revision });
    let active = true;
    async function check() {
      try {
        const { published } = await adminRequest<{ published: boolean }>(query);
        if (published && active) {
          setPublishedRevision(revision);
          window.clearInterval(timer);
        }
      } catch {
        // Keep showing the GitHub commit and deploy links during deployment.
      }
    }
    const timer = window.setInterval(check, 10000);
    void check();
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [publication]);

  function saveDraft(next: ArticleDraft) {
    setDraft(next);
    try {
      localStorage.setItem(draftKey, JSON.stringify(next));
    } catch {
      // The editor also works with browser storage disabled.
    }
  }

  function update(field: keyof Omit<ArticleDraft, 'sha' | 'frontmatter'>, value: string) {
    saveDraft({ ...draft, [field]: value });
  }

  function switchArticle(next: ArticleDraft, imported = false) {
    saveDraft(next);
    setBaseline(imported ? emptyDraft() : next);
    setError('');
    setPreview(false);
    setPublication(null);
    if (window.matchMedia('(max-width: 767px)').matches) {
      window.requestAnimationFrame(() => {
        editorRef.current?.focus({ preventScroll: true });
        editorRef.current?.scrollIntoView({ block: 'start' });
      });
    }
  }

  function requestSwitch(label: string, run: () => void) {
    const edited = Object.entries(draft).some(([field, value]) => value !== baseline[field as keyof ArticleDraft]);
    if (edited) {
      setPendingSwitch({ label, run });
    } else {
      run();
    }
  }

  async function work(action: () => Promise<void>) {
    setError('');
    setBusy(true);
    try {
      await action();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : '操作失败，请重试。');
    } finally {
      setBusy(false);
    }
  }

  function upload(file?: File) {
    if (!file) return;
    requestSwitch('导入 Markdown', () => work(async () => {
      if (file.size > articleSizeLimit) throw new Error('文章大小不能超过 256 KB。');
      const next = await adminRequest<ArticleDraft>('', {
        action: 'import', filename: file.name, source: await file.text(),
      });
      switchArticle({ ...next, date: next.date || emptyDraft().date }, true);
    }));
  }

  function openArticle(slug: string) {
    if (slug === draft.slug && draft.sha !== null) return;
    requestSwitch('切换文章', () => work(async () => {
      const next = await adminRequest<ArticleDraft>('?' + new URLSearchParams({ slug }));
      if (next.title) setTitles((current) => new Map(current).set(slug, next.title));
      switchArticle(next);
    }));
  }

  function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    void work(async () => {
      const next = await adminRequest<ArticlePublication>('', { action: 'publish', ...draft });
      setPublication(next);
      const committed = { ...draft, slug: next.slug, sha: next.sha };
      saveDraft(committed);
      setBaseline(committed);
      setTitles((current) => new Map(current).set(next.slug, committed.title));
      setArticles((paths) => mergeArticlePaths(paths ?? [], [next.slug]));
    });
  }

  const isPublished = publication !== null && publishedRevision === publication.revision;

  return (
    <div className={styles.workspace}>
      <div className={styles.toolbar}>
        <button type="button" disabled={busy} className="paper-button"
          onClick={() => requestSwitch('新建文章', () => switchArticle(emptyDraft()))}>
          <FilePlus size={16} aria-hidden="true" />
          新建文章
        </button>
        <label className={`paper-button ${styles.upload}`} data-disabled={busy}>
          <Upload size={16} aria-hidden="true" />
          上传 Markdown
          <input className="sr-only" type="file" accept=".md,.mdx" disabled={busy} onChange={(event) => {
            upload(event.currentTarget.files?.[0]);
            event.currentTarget.value = '';
          }} />
        </label>
      </div>
      <RepositoryFileTree
        paths={articles}
        titles={titles}
        error={listError}
        activeSlug={draft.sha === null ? null : draft.slug}
        busy={busy}
        onOpen={openArticle}
      />
      <section ref={editorRef} tabIndex={-1} aria-label="文章编辑" className={`paper-surface ${styles.editor}`}>
        <form onSubmit={publish}>
          <fieldset disabled={busy} className={styles.fields}>
            <div className={styles.metadata}>
              <label className={styles.field}>
                标题
                <input className={styles.control} required value={draft.title} maxLength={200}
                  onChange={(event) => update('title', event.target.value)} />
              </label>
              <label className={styles.field}>
                发布日期
                <input className={styles.control} required value={draft.date} placeholder="YYYY-MM-DD"
                  onChange={(event) => update('date', event.target.value)} />
              </label>
              <label className={styles.field}>
                文章路径
                <input className={styles.control} required readOnly={draft.sha !== null} value={draft.slug}
                  maxLength={200} placeholder="my-first-post"
                  onChange={(event) => update('slug', event.target.value)} />
              </label>
              <label className={styles.field}>
                标签（逗号分隔）
                <input className={styles.control} value={draft.tags} maxLength={1000}
                  onChange={(event) => update('tags', event.target.value)} />
              </label>
            </div>
            <label className={styles.field}>
              摘要
              <textarea className={styles.control} rows={2} value={draft.summary} maxLength={2000}
                onChange={(event) => update('summary', event.target.value)} />
            </label>
            <div className={styles.writing}>
              <div className={styles.writingHeader}>
                <label htmlFor="article-body">正文 Markdown</label>
                <div className={styles.modeSwitch} role="group" aria-label="正文视图">
                  <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>
                    <Pencil size={14} aria-hidden="true" />
                    编辑
                  </button>
                  <button type="button" aria-pressed={preview} onClick={() => setPreview(true)}>
                    <Eye size={16} aria-hidden="true" />
                    预览
                  </button>
                </div>
              </div>
              <textarea id="article-body" className={`${styles.control} ${styles.body}`} hidden={preview}
                required={!preview} value={draft.body} onChange={(event) => update('body', event.target.value)} />
              {preview && (
                <div className={`paper-reading ${styles.preview}`}>
                  {draft.body.trim() ? (
                    <div className="post-prose prose max-w-none">
                      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                        {draft.body}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <p className={styles.description}>填写正文后即可预览。</p>
                  )}
                </div>
              )}
            </div>
            {error && <p role="alert" className={styles.notice}>{error}</p>}
            <div className={styles.publishRow}>
              <button type="submit" className={`paper-button ${styles.primary}`}>
                <Send size={16} aria-hidden="true" />
                {busy ? '处理中…' : '发布文章'}
              </button>
            </div>
          </fieldset>
        </form>
        {publication && (
          <div className={styles.publication}>
            <p role="status">
              {isPublished ? <Check size={17} aria-hidden="true" /> : <Clock3 size={17} aria-hidden="true" />}
              {isPublished ? '已上线' : '已提交到 GitHub，等待 Netlify 部署。'}
            </p>
            <div className={styles.publicationLinks}>
              {isPublished && (
                <a href={publication.articleUrl}>查看文章 <ArrowUpRight size={14} aria-hidden="true" /></a>
              )}
              {publication.commit && (
                <a href={publication.commit}>查看提交 <ArrowUpRight size={14} aria-hidden="true" /></a>
              )}
              <a href={deploysUrl}>查看 Netlify 部署 <ArrowUpRight size={14} aria-hidden="true" /></a>
            </div>
          </div>
        )}
      </section>
      {pendingSwitch && (
        <Dialog open onClose={() => setPendingSwitch(null)} className={styles.draftDialog} role="alertdialog">
          <DialogBackdrop className={styles.draftBackdrop} />
          <div className={styles.draftDialogPosition}>
            <DialogPanel className={`paper-reading post-article ${styles.draftPanel}`}>
              <div className={styles.draftHeading}>
                <span className={styles.draftIcon}><NotebookPen size={20} aria-hidden="true" /></span>
                <DialogTitle className={styles.draftTitle}>替换当前草稿？</DialogTitle>
              </div>
              <Description className={styles.description}>
                继续操作会替换当前浏览器里的草稿。你可以先回到编辑器，保留这些改动。
              </Description>
              <div className={styles.draftActions}>
                <button type="button" className="paper-button" data-autofocus onClick={() => setPendingSwitch(null)}>
                  保留草稿
                </button>
                <button type="button" className={`paper-button ${styles.primary}`} onClick={() => {
                  setPendingSwitch(null);
                  pendingSwitch.run();
                }}>
                  {pendingSwitch.label}
                </button>
              </div>
            </DialogPanel>
          </div>
        </Dialog>
      )}
    </div>
  );
}

function mergeArticlePaths(first: string[], second: string[]) {
  return [...new Set([...first, ...second])].sort((a, b) => a.localeCompare(b));
}
