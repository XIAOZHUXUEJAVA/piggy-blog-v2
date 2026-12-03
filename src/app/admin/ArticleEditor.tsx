'use client';

import { useEffect, useState, type FormEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { articleSizeLimit, type ArticleDraft, type ArticlePublication } from '@/data/admin-article';

const draftKey = 'piggy-blog-v2:article-draft';
const deploysUrl = 'https://app.netlify.com/projects/xiaozhulzq/deploys';
const inputClass = 'w-full rounded border border-neutral-400 px-2 py-1.5';
const buttonClass = 'rounded border border-neutral-400 px-3 py-1.5 disabled:opacity-50';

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

export default function ArticleEditor() {
  const [draft, setDraft] = useState(emptyDraft);
  const [articles, setArticles] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [publication, setPublication] = useState<ArticlePublication | null>(null);
  const [publishedRevision, setPublishedRevision] = useState('');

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
      if (active) setArticles(paths);
    }).catch((failure: Error) => {
      if (active) setListError(failure.message);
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

  function switchArticle(next: ArticleDraft) {
    saveDraft(next);
    setError('');
    setPreview(false);
    setPublication(null);
  }

  function canSwitch() {
    return !(draft.body || draft.title) || window.confirm('切换文章会替换当前浏览器里的草稿。继续吗？');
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
    if (!file || !canSwitch()) return;
    void work(async () => {
      if (file.size > articleSizeLimit) throw new Error('文章大小不能超过 256 KB。');
      const next = await adminRequest<ArticleDraft>('', {
        action: 'import', filename: file.name, source: await file.text(),
      });
      switchArticle({ ...next, date: next.date || emptyDraft().date });
    });
  }

  function openArticle(slug: string) {
    if (!slug || !canSwitch()) return;
    void work(async () => {
      const next = await adminRequest<ArticleDraft>('?' + new URLSearchParams({ slug }));
      switchArticle(next);
    });
  }

  function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    void work(async () => {
      const next = await adminRequest<ArticlePublication>('', { action: 'publish', ...draft });
      setPublication(next);
      saveDraft({ ...draft, slug: next.slug, sha: next.sha });
      setArticles((paths) => [...new Set([...paths, next.slug])].sort((a, b) => a.localeCompare(b)));
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <button type="button" disabled={busy} className={buttonClass} onClick={() => {
          if (canSwitch()) switchArticle(emptyDraft());
        }}>新建文章</button>
        <label className="space-y-1">
          <span className="block">上传 Markdown</span>
          <input type="file" accept=".md,.mdx" disabled={busy} onChange={(event) => {
            upload(event.currentTarget.files?.[0]);
            event.currentTarget.value = '';
          }} />
        </label>
        <label className="space-y-1">
          <span className="block">打开仓库里的文章</span>
          <select className={inputClass} value="" disabled={busy || articles.length === 0}
            onChange={(event) => openArticle(event.currentTarget.value)}>
            <option value="">选择文章</option>
            {articles.map((slug) => <option key={slug} value={slug}>{slug}</option>)}
          </select>
        </label>
      </div>
      {listError && <p role="alert" className="text-red-700">{listError}</p>}
      <form onSubmit={publish} className="space-y-4">
        <fieldset disabled={busy} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="block">标题</span>
              <input className={inputClass} required value={draft.title} maxLength={200}
                onChange={(event) => update('title', event.target.value)} />
            </label>
            <label className="space-y-1">
              <span className="block">发布日期</span>
              <input className={inputClass} required value={draft.date} placeholder="YYYY-MM-DD"
                onChange={(event) => update('date', event.target.value)} />
            </label>
            <label className="space-y-1">
              <span className="block">文章路径</span>
              <input className={inputClass} required readOnly={draft.sha !== null} value={draft.slug}
                maxLength={200} placeholder="my-first-post"
                onChange={(event) => update('slug', event.target.value)} />
            </label>
            <label className="space-y-1">
              <span className="block">标签（逗号分隔）</span>
              <input className={inputClass} value={draft.tags} maxLength={1000}
                onChange={(event) => update('tags', event.target.value)} />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="block">摘要</span>
            <textarea className={inputClass} rows={2} value={draft.summary} maxLength={2000}
              onChange={(event) => update('summary', event.target.value)} />
          </label>
          <div className="flex items-center justify-between">
            <label htmlFor="article-body">正文 Markdown</label>
            <button type="button" className={buttonClass} aria-pressed={preview}
              onClick={() => setPreview(!preview)}>{preview ? '继续编辑' : '预览'}</button>
          </div>
          <textarea id="article-body" className={inputClass + ' min-h-96 font-mono'} hidden={preview}
            required={!preview} value={draft.body} onChange={(event) => update('body', event.target.value)} />
          {preview && (
            <div className="prose max-w-none rounded border border-neutral-300 px-5 py-4">
              <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                {draft.body}
              </ReactMarkdown>
            </div>
          )}
          <button className="rounded bg-neutral-900 px-4 py-2 text-white disabled:opacity-50">
            {busy ? '处理中…' : '发布文章'}
          </button>
        </fieldset>
      </form>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {publication && (
        <div className="space-y-2 border-t pt-4" role="status">
          <p>{publishedRevision === publication.revision ? '已上线' : '已提交到 GitHub，等待 Netlify 部署。'}</p>
          <div className="flex flex-wrap gap-4">
            {publishedRevision === publication.revision && <a className="underline" href={publication.articleUrl}>查看文章</a>}
            {publication.commit && <a className="underline" href={publication.commit}>查看提交</a>}
            <a className="underline" href={deploysUrl}>查看 Netlify 部署</a>
          </div>
        </div>
      )}
    </div>
  );
}
