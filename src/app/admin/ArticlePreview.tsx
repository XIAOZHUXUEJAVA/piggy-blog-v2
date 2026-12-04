'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { articleMdxComponents } from '@/components/blog/articleMdxComponents';
import styles from './Admin.module.css';

type PreviewResult = { content: ReactNode } | { error: unknown };

export default function ArticlePreview({ source }: { source: string }) {
  const t = useTranslations('Admin.editor');
  const errors = useTranslations('Admin.errors');
  const [result, setResult] = useState<PreviewResult | null>(null);

  useEffect(() => {
    if (!source.trim()) return;
    let active = true;
    import('../../../scripts/mdx/render-article-preview.mjs')
      .then(({ renderArticlePreview }) => renderArticlePreview(source, articleMdxComponents))
      .then((content) => {
        if (active) setResult({ content });
      })
      .catch((error: unknown) => {
        if (active) setResult({ error });
      });
    return () => { active = false; };
  }, [source]);

  return (
    <div className={`paper-reading ${styles.preview}`}>
      {!source.trim() ? <p className={styles.description}>{t('emptyPreview')}</p>
        : !result ? <p role="status" className={styles.description}>{t('loadingPreview')}</p>
        : 'error' in result ? (
          <p role="alert" className={styles.notice}>
            {result.error instanceof Error && result.error.name === 'UnsupportedArticleMdx'
              ? errors('unsupportedMdx')
              : errors('compileFailed', { details: result.error instanceof Error ? result.error.message : '' })}
          </p>
        ) : <div className="post-prose prose max-w-none">{result.content}</div>}
    </div>
  );
}
