'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { FilePlus, Upload } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import {
  articleSizeLimit, type ArticleChange, type ArticleDeletion, type ArticleDeploymentStatus, type ArticleDraft,
  type ArticleSave, type RepositoryArticle,
} from '@/data/admin-article';
import type { SiteLocale } from '@/i18n/routing';
import ArticleEditorFields from './ArticleEditorFields';
import ArticleEditorConfirmation, { type Confirmation } from './ArticleEditorConfirmation';
import ArticlePublicationStatus from './ArticlePublicationStatus';
import { articleDraftStorage, hasDraftChanges, type StoredArticleDraft } from './article-draft-storage';
import RepositoryFileTree from './RepositoryFileTree';
import { watchArticleDeployment, type ArticleDeploymentOutcome } from './watch-article-deployment';
import styles from './ArticleEditor.module.css';
import type { PendingArticleImage } from './pending-article-image';

function emptyDraft(): ArticleDraft {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts();
  const date = ['year', 'month', 'day'].map((type) => parts.find((part) => part.type === type)?.value).join('-');
  return { slug: '', sha: null, title: '', date, tags: '', summary: '', body: '', frontmatter: '' };
}

// Pending images only live in memory; drop stale local-image references from
// restored drafts so they cannot render as broken or be published verbatim.
function withoutStaleImages(snapshot: StoredArticleDraft): StoredArticleDraft {
  if (!/(?:blob:|pending-image:)/.test(snapshot.draft.body)) return snapshot;
  const body = snapshot.draft.body.replace(/!\[([^\]]*)\]\((?:blob:|pending-image:)[^)]*\)(?:\{width=\d+\})?/g, '$1');
  return body === snapshot.draft.body ? snapshot : { ...snapshot, draft: { ...snapshot.draft, body } };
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
  const [pendingImages, setPendingImages] = useState<PendingArticleImage[]>([]);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [change, setChange] = useState<ArticleChange | null>(null);
  const [deployment, setDeployment] = useState<{ change: ArticleChange; outcome: ArticleDeploymentOutcome } | null>(null);
  const editorRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const restored = articleDraftStorage.restore(initialDraft);
      const snapshot = restored ? withoutStaleImages(restored) : null;
      if (snapshot && snapshot !== restored) articleDraftStorage.remember(snapshot);
      setActiveDraft(snapshot);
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

  function addPendingImage(image: PendingArticleImage) {
    setPendingImages((images) => [...images, image]);
  }

  function clearPendingImages() {
    pendingImages.forEach((image) => URL.revokeObjectURL(image.url));
    setPendingImages([]);
  }

  function update(field: keyof Omit<ArticleDraft, 'sha' | 'frontmatter'>, value: string) {
    saveDraft({ ...draft, [field]: value });
  }

  function switchArticle(next: ArticleDraft, nextBaseline = next, restored?: StoredArticleDraft) {
    clearPendingImages();
    if (restored) {
      const snapshot = withoutStaleImages(restored);
      articleDraftStorage.remember(snapshot);
      setActiveDraft(snapshot);
    } else {
      saveDraft(next, nextBaseline, null);
    }
    setLocalDrafts(articleDraftStorage.list());
    setError('');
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
      let body = draft.body;
      for (const image of pendingImages) {
        const placeholder = 'pending-image:' + image.id;
        if (!body.includes(placeholder)) continue;
        const form = new FormData();
        form.append('slug', draft.slug);
        form.append('file', image.file);
        const response = await fetch('/api/admin/images', { method: 'POST', headers: { 'Accept-Language': locale }, body: form });
        const result = await response.json();
        if (!response.ok) throw new AdminRequestError(result.error || errors('imageUploadFailed'));
        body = body.split(placeholder).join(result.url);
      }
      const next = await adminRequest<ArticleSave>(locale, '', { action: saveAsDraft ? 'saveDraft' : 'publish', ...draft, body });
      pendingImages.forEach((image) => URL.revokeObjectURL(image.url));
      setPendingImages([]);
      setChange(next);
      const committed = { ...draft, body, slug: next.slug, sha: next.sha };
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
        <ArticleEditorFields
          draft={draft}
          update={update}
          pendingImages={pendingImages}
          onPendingImage={addPendingImage}
          error={error}
          draftReady={draftReady}
          canCommit={canCommit}
          isDraft={isDraft}
          busy={busy}
          onDelete={confirmDelete}
          onSubmit={save}
        />
        {change && (
          <ArticlePublicationStatus
            change={change}
            statusMessage={statusMessage}
            isDeployed={isDeployed}
            hasOutcome={outcome !== null}
            locale={locale}
          />
        )}
      </section>
      <ArticleEditorConfirmation
        confirmation={confirmation}
        onClose={() => setConfirmation(null)}
        onConfirm={(run) => {
          setConfirmation(null);
          run();
        }}
      />
    </div>
  );
}

