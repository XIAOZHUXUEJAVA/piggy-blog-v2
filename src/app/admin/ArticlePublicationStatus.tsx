'use client';

import { ArrowUpRight, Check, CircleAlert, Clock3 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { getPathname } from '@/i18n/navigation';
import type { SiteLocale } from '@/i18n/routing';
import type { ArticleChange } from '@/data/admin-article';
import styles from './ArticlePublicationStatus.module.css';

const deploysUrl = 'https://app.netlify.com/projects/xiaozhulzq/deploys';

interface Props {
  change: ArticleChange;
  statusMessage: string;
  isDeployed: boolean;
  hasOutcome: boolean;
  locale: SiteLocale;
}

export default function ArticlePublicationStatus({ change, statusMessage, isDeployed, hasOutcome, locale }: Props) {
  const t = useTranslations('Admin.editor');
  const StatusIcon = isDeployed ? Check : hasOutcome ? CircleAlert : Clock3;

  return (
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
  );
}
