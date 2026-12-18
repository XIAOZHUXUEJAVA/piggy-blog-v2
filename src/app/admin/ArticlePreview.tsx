'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { articleMdxComponents } from '@/components/blog/articleMdxComponents';
import admin from './Admin.module.css';
import styles from './ArticleEditor.module.css';
import type { PendingArticleImage } from './pending-article-image';

type PreviewResult = { content: ReactNode } | { error: unknown };

export default function ArticlePreview({ source, pendingImages = [] }: { source: string; pendingImages?: PendingArticleImage[] }) {
  const t = useTranslations('Admin.editor');
  const errors = useTranslations('Admin.errors');
  const previewSource = pendingImages.reduce((text, image) => text.split('pending-image:' + image.id).join(image.url), source);
  const [result, setResult] = useState<PreviewResult | null>(null);

  useEffect(() => {
    if (!previewSource.trim()) return;
    let active = true;
    import('../../../scripts/mdx/render-article-preview.mjs')
      .then(({ renderArticlePreview }) => renderArticlePreview(previewSource, articleMdxComponents))
      .then((content) => {
        if (active) setResult({ content });
      })
      .catch((error: unknown) => {
        if (active) setResult({ error });
      });
    return () => { active = false; };
  }, [previewSource]);

  return (
    <div className={`paper-reading ${styles.preview}`}>
      {!previewSource.trim() ? <p className={admin.description}>{t('emptyPreview')}</p>
        : !result ? <p role="status" className={admin.description}>{t('loadingPreview')}</p>
        : 'error' in result ? (
          <p role="alert" className={admin.notice}>
            {result.error instanceof Error && result.error.name === 'UnsupportedArticleMdx'
              ? errors('unsupportedMdx')
              : errors('compileFailed', { details: result.error instanceof Error ? result.error.message : '' })}
          </p>
        ) : <div className="post-prose prose max-w-none">{result.content}</div>}
    </div>
  );
}
