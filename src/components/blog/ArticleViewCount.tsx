'use client';

import { Eye } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePageView } from '@/hooks/use-page-view';

export default function ArticleViewCount({ slug }: { slug: string }) {
  const t = useTranslations('Post');
  const views = usePageView(`/api/article-views?${new URLSearchParams({ slug })}`)?.views;
  if (views === undefined) return null;
  return (
    <div>
      <dt className="sr-only">{t('views')}</dt>
      <dd className="flex items-center justify-center gap-2">
        <Eye size={14} aria-hidden="true" />
        {t('viewCount', { count: views })}
      </dd>
    </div>
  );
}
