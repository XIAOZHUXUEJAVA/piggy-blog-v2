'use client';

import { useTranslations } from 'next-intl';
import { Eye, NotebookPen, Pencil, Send, Trash2 } from 'lucide-react';
import type { FormEvent } from 'react';
import type { ArticleDraft } from '@/data/admin-article';
import ArticlePreview from './ArticlePreview';
import admin from './Admin.module.css';
import styles from './ArticleEditor.module.css';

type EditableField = keyof Omit<ArticleDraft, 'sha' | 'frontmatter'>;

interface Props {
  draft: ArticleDraft;
  update: (field: EditableField, value: string) => void;
  preview: boolean;
  setPreview: (preview: boolean) => void;
  error: string;
  draftReady: boolean;
  canCommit: boolean;
  isDraft: boolean;
  busy: boolean;
  onDelete: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export default function ArticleEditorFields({
  draft,
  update,
  preview,
  setPreview,
  error,
  draftReady,
  canCommit,
  isDraft,
  busy,
  onDelete,
  onSubmit,
}: Props) {
  const t = useTranslations('Admin.editor');

  return (
    <form onSubmit={onSubmit}>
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
        {error && <p role="alert" className={admin.notice}>{error}</p>}
        <div className={styles.publishRow}>
          {draft.sha && (
            <button type="button" disabled={!canCommit} className={`paper-button ${styles.deleteButton}`} onClick={onDelete}>
              <Trash2 size={16} aria-hidden="true" />
              {t('delete')}
            </button>
          )}
          <div className={styles.saveActions}>
            <button type="submit" value={isDraft ? 'draft' : 'publish'} disabled={!canCommit}
              className={`paper-button ${admin.primary}`}>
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
  );
}
