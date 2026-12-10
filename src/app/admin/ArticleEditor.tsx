'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Description, Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import { ArrowUpRight, Check, CircleAlert, Clock3, Eye, FilePlus, NotebookPen, Pencil, Send, Trash2, Upload } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import {
  articleSizeLimit, type ArticleChange, type ArticleDeletion, type ArticleDeploymentStatus, type ArticleDraft,
  type ArticleSave, type RepositoryArticle,
} from '@/data/admin-article';
import { getPathname } from '@/i18n/navigation';
import type { SiteLocale } from '@/i18n/routing';
import ArticlePreview from './ArticlePreview';
import { articleDraftStorage, hasDraftChanges, type StoredArticleDraft } from './article-draft-storage';
import RepositoryFileTree from './RepositoryFileTree';
import { watchArticleDeployment, type ArticleDeploymentOutcome } from './watch-article-deployment';
import styles from './Admin.module.css';

const deploysUrl = 'https://app.netlify.com/projects/xiaozhulzq/deploys';

function emptyDraft(): ArticleDraft {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts();
  const date = ['year', 'month', 'day'].map((type) => parts.find((part) => part.type === type)?.value).join('-');
  return { slug: '', sha: null, title: '', date, tags: '', summary: '', body: '', frontmatter: '' };
}

class AdminRequestError extends Error {}

async function adminRequest<T>(locale: string, query = '', payload?: object, signal?: AbortSignal): Promise<T> {
  const headers = { 'Accept-Language': locale };
  const response = await fetch('/api/admin/articles' + query, payload ? {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  } : { headers, cache: 'no-store', signal });
  const data = await response.json();
  if (!response.ok) throw new AdminRequestError(data.error);
  return data;
}

type Confirmation = {
  label: string;
  run: () => void;
  deleteTitle?: string;
};

export default function ArticleEditor() {
  const locale = useLocale() as SiteLocale;
  const t = useTranslations('Admin.editor');
  const repository = useTranslations('Admin.repository');
  const errors = useTranslations('Admin.errors');
  const requestFailed = errors('requestFailed');
  const [initialDraft] = useState(emptyDraft);
  const [activeDraft, setActiveDraft] = useState<StoredArticleDraft | null>(null);
  const draft = activeDraft?.draft ?? initialDraft;
  const baseline = activeDraft?.baseline ?? initialDraft;
  const [draftReady, setDraftReady] = useState(false);
  const [localDrafts, setLocalDrafts] = useState<StoredArticleDraft[]>([]);
  const [articles, setArticles] = useState<RepositoryArticle[] | null>(null);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [preview, setPreview] = useState(false);
  const [change, setChange] = useState<ArticleChange | null>(null);
  const [deployment, setDeployment] = useState<{ change: ArticleChange; outcome: ArticleDeploymentOutcome } | null>(null);
  const editorRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setActiveDraft(articleDraftStorage.restore(initialDraft));
      setLocalDrafts(articleDraftStorage.list());
      setDraftReady(true);
    });
    const refreshDrafts = () => setLocalDrafts(articleDraftStorage.list());
    window.addEventListener('storage', refreshDrafts);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('storage', refreshDrafts);
    };
  }, [initialDraft]);

  useEffect(() => {
    let active = true;
    adminRequest<RepositoryArticle[]>(locale).then((entries) => {
      if (active) setArticles(entries);
    }).catch((failure: unknown) => {
      if (active) {
        setListError(failure instanceof AdminRequestError && failure.message ? failure.message : requestFailed);
        setArticles([]);
      }
    });
    return () => { active = false; };
  }, [locale, requestFailed]);

  useEffect(() => {
    if (!change) return;
    const params = new URLSearchParams({ slug: change.slug, revision: change.revision });
    if (change.kind !== 'deleted') params.set('sha', change.sha);
    return watchArticleDeployment(
      (signal) => adminRequest<ArticleDeploymentStatus>(locale, '?' + params, undefined, signal),
      (outcome) => setDeployment({ change, outcome }),
    );
  }, [change, locale]);

  const currentArticle = draft.sha === null ? undefined : articles?.find(({ slug }) => slug === draft.slug);
  const isDraft = currentArticle?.isDraft === true;
  const canCommit = draftReady && !busy && articles !== null;
  const otherDrafts = localDrafts.filter(({ id }) => id !== activeDraft?.id);

  function saveDraft(next: ArticleDraft, nextBaseline = baseline, previous = activeDraft) {
    setActiveDraft(articleDraftStorage.save(next, nextBaseline, previous));
  }

  function update(field: keyof Omit<ArticleDraft, 'sha' | 'frontmatter'>, value: string) {
    saveDraft({ ...draft, [field]: value });
  }

  function switchArticle(next: ArticleDraft, nextBaseline = next, restored?: StoredArticleDraft) {
    if (restored) {
      articleDraftStorage.remember(restored);
      setActiveDraft(restored);
    } else {
      saveDraft(next, nextBaseline, null);
    }
    setLocalDrafts(articleDraftStorage.list());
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
    if (hasDraftChanges(draft, baseline)) {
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
      setError(failure instanceof AdminRequestError && failure.message ? failure.message : requestFailed);
    } finally {
      setBusy(false);
    }
  }

  function upload(file?: File) {
    if (!file) return;
    requestSwitch(t('import'), () => work(async () => {
      if (file.size > articleSizeLimit) throw new AdminRequestError(errors('sizeLimit'));
      const next = await adminRequest<ArticleDraft>(locale, '', {
        action: 'import', filename: file.name, source: await file.text(),
      });
      const initial = emptyDraft();
      switchArticle({ ...next, date: next.date || initial.date }, initial);
    }));
  }

  function openArticle(slug: string) {
    if (slug === draft.slug && draft.sha !== null) return;
    requestSwitch(t('switchArticle'), () => work(async () => {
      const { isDraft, ...next } = await adminRequest<ArticleDraft & Pick<RepositoryArticle, 'isDraft'>>(locale,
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
      const next = await adminRequest<ArticleSave>(locale, '', { action: saveAsDraft ? 'saveDraft' : 'publish', ...draft });
      setChange(next);
      const committed = { ...draft, slug: next.slug, sha: next.sha };
      saveDraft(committed, committed);
      setLocalDrafts(articleDraftStorage.list());
      updateArticle({ slug: next.slug, title: committed.title.trim(), isDraft: next.kind === 'draft' });
    });
  }

  function confirmDelete() {
    const { slug, sha, title } = draft;
    if (!canCommit || !sha) return;
    setConfirmation({
      label: t('delete'),
      deleteTitle: currentArticle?.title || title || slug,
      run: () => work(async () => {
        const removed = await adminRequest<ArticleDeletion>(locale, '', { action: 'delete', slug, sha });
        articleDraftStorage.discard(activeDraft);
        setArticles((current) => current?.filter((article) => article.slug !== slug) ?? []);
        switchArticle(emptyDraft());
        setChange(removed);
      }),
    });
  }

  const outcome = deployment?.change === change ? deployment.outcome : null;
  const isDeployed = outcome === 'deployed';
  const changeMessage = change?.kind === 'deleted'
    ? isDeployed ? 'deleted' : 'deleting'
    : change?.kind === 'draft'
      ? isDeployed ? 'draftDeployed' : 'draftDeploying'
      : isDeployed ? 'published' : 'publishing';
  const statusMessage = outcome === 'superseded' ? 'deploySuperseded' : outcome === 'timedOut' ? 'deployTimedOut' : changeMessage;
  const StatusIcon = isDeployed ? Check : outcome ? CircleAlert : Clock3;

  return (
    <div className={styles.workspace}>
      <div className={styles.toolbar}>
        <button type="button" disabled={busy || !draftReady} className="paper-button"
          onClick={() => requestSwitch(t('new'), () => switchArticle(emptyDraft()))}>
          <FilePlus size={16} aria-hidden="true" />
          {t('new')}
        </button>
        <label className={`paper-button ${styles.upload}`} data-disabled={busy || !draftReady}>
          <Upload size={16} aria-hidden="true" />
          {t('upload')}
          <input className="sr-only" type="file" accept=".md,.mdx" disabled={busy || !draftReady} onChange={(event) => {
            upload(event.currentTarget.files?.[0]);
            event.currentTarget.value = '';
          }} />
        </label>
        {otherDrafts.length > 0 && (
          <select className={`${styles.control} ${styles.draftSelect}`} aria-label={t('localDrafts')} value="" disabled={busy || !draftReady}
            onChange={(event) => {
              const restored = articleDraftStorage.list().find(({ id }) => id === event.currentTarget.value);
              if (restored) requestSwitch(t('openLocalDraft'), () => switchArticle(restored.draft, restored.baseline, restored));
            }}>
            <option value="" disabled>{t('localDrafts')}</option>
            {otherDrafts.map(({ id, draft: item }) => <option key={id} value={id}>{item.title || item.slug || t('untitledDraft')}</option>)}
          </select>
        )}
      </div>
      <RepositoryFileTree
        articles={articles}
        error={listError}
        activeSlug={draft.sha === null ? null : draft.slug}
        busy={busy || !draftReady}
        onOpen={openArticle}
      />
      <section ref={editorRef} tabIndex={-1} aria-label={t('label')} className={`paper-surface ${styles.editor}`}>
        {currentArticle && (
          <p className={styles.editorStatus}>
            {t('repositoryStatus')}
            <span className="paper-tag">
              {repository(currentArticle.isDraft === null ? 'unknown' : isDraft ? 'draft' : 'published')}
            </span>
          </p>
        )}
        <form onSubmit={save}>
          <fieldset disabled={busy || !draftReady} className={styles.fields}>
            <div className={styles.metadata}>
              <label className={styles.field}>
                {t('title')}
                <input className={styles.control} required value={draft.title} maxLength={200}
                  onChange={(event) => update('title', event.target.value)} />
              </label>
              <label className={styles.field}>
                {t('date')}
                <input className={styles.control} required value={draft.date} placeholder="YYYY-MM-DD"
                  onChange={(event) => update('date', event.target.value)} />
              </label>
              <label className={styles.field}>
                {t('slug')}
                <input className={styles.control} required readOnly={draft.sha !== null} value={draft.slug}
                  maxLength={200} placeholder="my-first-post"
                  onChange={(event) => update('slug', event.target.value)} />
              </label>
              <label className={styles.field}>
                {t('tags')}
                <input className={styles.control} value={draft.tags} maxLength={1000}
                  onChange={(event) => update('tags', event.target.value)} />
              </label>
            </div>
            <label className={styles.field}>
              {t('summary')}
              <textarea className={styles.control} rows={2} value={draft.summary} maxLength={2000}
                onChange={(event) => update('summary', event.target.value)} />
            </label>
            <div className={styles.writing}>
              <div className={styles.writingHeader}>
                <label htmlFor="article-body">{t('body')}</label>
                <div className={styles.modeSwitch} role="group" aria-label={t('view')}>
                  <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>
                    <Pencil size={14} aria-hidden="true" />
                    {t('edit')}
                  </button>
                  <button type="button" aria-pressed={preview} onClick={() => setPreview(true)}>
                    <Eye size={16} aria-hidden="true" />
                    {t('preview')}
                  </button>
                </div>
              </div>
              <textarea id="article-body" className={`${styles.control} ${styles.body}`} hidden={preview}
                value={draft.body} onChange={(event) => update('body', event.target.value)} />
              {preview && <ArticlePreview source={draft.body} />}
            </div>
            {error && <p role="alert" className={styles.notice}>{error}</p>}
            <div className={styles.publishRow}>
              {draft.sha && (
                <button type="button" disabled={!canCommit} className={`paper-button ${styles.deleteButton}`} onClick={confirmDelete}>
                  <Trash2 size={16} aria-hidden="true" />
                  {t('delete')}
                </button>
              )}
              <div className={styles.saveActions}>
                <button type="submit" value={isDraft ? 'draft' : 'publish'} disabled={!canCommit}
                  className={`paper-button ${styles.primary}`}>
                  {isDraft ? <NotebookPen size={16} aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}
                  {t(busy ? 'busy' : isDraft ? 'saveDraft' : 'publish')}
                </button>
                <button type="submit" value={isDraft ? 'publish' : 'draft'} disabled={!canCommit} className="paper-button">
                  {t(isDraft ? 'publishDraft' : draft.sha ? 'markDraft' : 'saveAsDraft')}
                </button>
              </div>
            </div>
          </fieldset>
        </form>
        {change && (
          <div className={styles.publication}>
            <p role="status">
              <StatusIcon size={17} aria-hidden="true" />
              {t(statusMessage)}
            </p>
            <div className={styles.publicationLinks}>
              {isDeployed && change.kind === 'published' && (
                <a href={getPathname({ href: change.articleUrl, locale })}>
                  {t('viewArticle')} <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              )}
              {change.commit && (
                <a href={change.commit}>{t('viewCommit')} <ArrowUpRight size={14} aria-hidden="true" /></a>
              )}
              <a href={deploysUrl}>{t('viewDeploys')} <ArrowUpRight size={14} aria-hidden="true" /></a>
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
                <DialogTitle className={styles.draftTitle}>{t(confirmation.deleteTitle ? 'deleteTitle' : 'replaceTitle')}</DialogTitle>
              </div>
              <Description className={styles.description}>
                {confirmation.deleteTitle
                  ? t('deleteDescription', { title: confirmation.deleteTitle })
                  : t('replaceDescription')}
              </Description>
              <div className={styles.draftActions}>
                <button type="button" className="paper-button" data-autofocus onClick={() => setConfirmation(null)}>
                  {t(confirmation.deleteTitle ? 'cancel' : 'keepDraft')}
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
