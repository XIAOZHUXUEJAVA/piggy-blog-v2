'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Description, Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import { ArrowUpRight, Check, Clock3, Eye, FilePlus, NotebookPen, Pencil, Send, Trash2, Upload } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import {
  articleSizeLimit, type ArticleChange, type ArticleDeletion, type ArticleDraft, type ArticleSave, type RepositoryArticle,
} from '@/data/admin-article';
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

type Confirmation = {
  label: string;
  run: () => void;
  deleteTitle?: string;
};

export default function ArticleEditor() {
  const [draft, setDraft] = useState(emptyDraft);
  const [baseline, setBaseline] = useState(draft);
  const [articles, setArticles] = useState<RepositoryArticle[] | null>(null);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [preview, setPreview] = useState(false);
  const [change, setChange] = useState<ArticleChange | null>(null);
  const [deployedChange, setDeployedChange] = useState<ArticleChange | null>(null);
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
    adminRequest<RepositoryArticle[]>().then((entries) => {
      if (active) setArticles(entries);
    }).catch((failure: Error) => {
      if (active) {
        setListError(failure.message);
        setArticles([]);
      }
    });
    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!change) return;
    const pending = change;
    const { slug, revision } = pending;
    const query = '?' + new URLSearchParams({ slug, revision });
    let active = true;
    async function check() {
      try {
        const { deployed } = await adminRequest<{ deployed: boolean }>(query);
        if (deployed && active) {
          setDeployedChange(pending);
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
  }, [change]);

  const currentArticle = draft.sha === null ? undefined : articles?.find(({ slug }) => slug === draft.slug);
  const isDraft = currentArticle?.isDraft === true;
  const canCommit = !busy && articles !== null;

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
    setChange(null);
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
      setConfirmation({ label, run });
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
      const { isDraft, ...next } = await adminRequest<ArticleDraft & Pick<RepositoryArticle, 'isDraft'>>(
        '?' + new URLSearchParams({ slug }),
      );
      updateArticle({ slug, title: next.title, isDraft });
      switchArticle(next);
    }));
  }

  function updateArticle(article: RepositoryArticle) {
    setArticles((current) => [
      ...(current ?? []).filter(({ slug }) => slug !== article.slug), article,
    ].sort((first, second) => first.slug.localeCompare(second.slug)));
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canCommit) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const saveAsDraft = submitter instanceof HTMLButtonElement ? submitter.value === 'draft' : isDraft;
    void work(async () => {
      const next = await adminRequest<ArticleSave>('', { action: saveAsDraft ? 'saveDraft' : 'publish', ...draft });
      setChange(next);
      const committed = { ...draft, slug: next.slug, sha: next.sha };
      saveDraft(committed);
      setBaseline(committed);
      updateArticle({ slug: next.slug, title: committed.title.trim(), isDraft: next.kind === 'draft' });
    });
  }

  function confirmDelete() {
    const { slug, sha, title } = draft;
    if (!canCommit || !sha) return;
    setConfirmation({
      label: '彻底删除',
      deleteTitle: currentArticle?.title || title || slug,
      run: () => work(async () => {
        const removed = await adminRequest<ArticleDeletion>('', { action: 'delete', slug, sha });
        setArticles((current) => current?.filter((article) => article.slug !== slug) ?? []);
        switchArticle(emptyDraft());
        setChange(removed);
      }),
    });
  }

  const isDeployed = change !== null && change === deployedChange;
  const changeMessage = change?.kind === 'deleted'
    ? isDeployed ? '删除已部署' : '已从 GitHub 仓库删除，等待 Netlify 部署。'
    : change?.kind === 'draft'
      ? isDeployed ? '草稿已保存，公开站点已更新。' : '草稿已保存到 GitHub，等待 Netlify 部署。'
      : isDeployed ? '已上线' : '已提交到 GitHub，等待 Netlify 部署。';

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
        articles={articles}
        error={listError}
        activeSlug={draft.sha === null ? null : draft.slug}
        busy={busy}
        onOpen={openArticle}
      />
      <section ref={editorRef} tabIndex={-1} aria-label="文章编辑" className={`paper-surface ${styles.editor}`}>
        {currentArticle && (
          <p className={styles.editorStatus}>
            仓库状态
            <span className="paper-tag">
              {currentArticle.isDraft === null ? '状态未知' : isDraft ? '草稿' : '已发布'}
            </span>
          </p>
        )}
        <form onSubmit={save}>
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
                value={draft.body} onChange={(event) => update('body', event.target.value)} />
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
              {draft.sha && (
                <button type="button" disabled={!canCommit} className={`paper-button ${styles.deleteButton}`} onClick={confirmDelete}>
                  <Trash2 size={16} aria-hidden="true" />
                  彻底删除
                </button>
              )}
              <div className={styles.saveActions}>
                <button type="submit" value={isDraft ? 'draft' : 'publish'} disabled={!canCommit}
                  className={`paper-button ${styles.primary}`}>
                  {isDraft ? <NotebookPen size={16} aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}
                  {busy ? '处理中…' : isDraft ? '保存草稿' : '发布文章'}
                </button>
                <button type="submit" value={isDraft ? 'publish' : 'draft'} disabled={!canCommit} className="paper-button">
                  {isDraft ? '取消草稿并发布' : draft.sha ? '设为草稿' : '保存为草稿'}
                </button>
              </div>
            </div>
          </fieldset>
        </form>
        {change && (
          <div className={styles.publication}>
            <p role="status">
              {isDeployed ? <Check size={17} aria-hidden="true" /> : <Clock3 size={17} aria-hidden="true" />}
              {changeMessage}
            </p>
            <div className={styles.publicationLinks}>
              {isDeployed && change.kind === 'published' && (
                <a href={change.articleUrl}>查看文章 <ArrowUpRight size={14} aria-hidden="true" /></a>
              )}
              {change.commit && (
                <a href={change.commit}>查看提交 <ArrowUpRight size={14} aria-hidden="true" /></a>
              )}
              <a href={deploysUrl}>查看 Netlify 部署 <ArrowUpRight size={14} aria-hidden="true" /></a>
            </div>
          </div>
        )}
      </section>
      {confirmation && (
        <Dialog open onClose={() => setConfirmation(null)} className={styles.draftDialog} role="alertdialog">
          <DialogBackdrop className={styles.draftBackdrop} />
          <div className={styles.draftDialogPosition}>
            <DialogPanel className={`paper-reading post-article ${styles.draftPanel}`}>
              <div className={styles.draftHeading}>
                <span className={styles.draftIcon}>
                  {confirmation.deleteTitle ? <Trash2 size={20} aria-hidden="true" /> : <NotebookPen size={20} aria-hidden="true" />}
                </span>
                <DialogTitle className={styles.draftTitle}>{confirmation.deleteTitle ? '彻底删除文章？' : '替换当前草稿？'}</DialogTitle>
              </div>
              <Description className={styles.description}>
                {confirmation.deleteTitle
                  ? <>将从 GitHub 的 main 分支删除《{confirmation.deleteTitle}》及当前编辑内容。部署完成后，公开页面也会移除。后台没有撤销操作。</>
                  : '继续操作会替换当前浏览器里的草稿。你可以先回到编辑器，保留这些改动。'}
              </Description>
              <div className={styles.draftActions}>
                <button type="button" className="paper-button" data-autofocus onClick={() => setConfirmation(null)}>
                  {confirmation.deleteTitle ? '取消' : '保留草稿'}
                </button>
                <button type="button" className={`paper-button ${confirmation.deleteTitle ? styles.danger : styles.primary}`} onClick={() => {
                  setConfirmation(null);
                  confirmation.run();
                }}>
                  {confirmation.label}
                </button>
              </div>
            </DialogPanel>
          </div>
        </Dialog>
      )}
    </div>
  );
}
