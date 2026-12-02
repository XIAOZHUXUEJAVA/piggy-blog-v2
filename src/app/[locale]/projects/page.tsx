import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { localizedPageMetadata } from '@/i18n/page-metadata';
import PageHeader from '@/components/ui/PageHeader';
import projectsData from '@/data/projectsData';
import ProjectsList from '@/components/projects/ProjectsList';
import styles from '@/components/projects/ProjectsPage.module.css';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'Projects' });
  return localizedPageMetadata(t('title'), t('description'), '/projects', locale);
}

export default async function ProjectsPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Projects' });

  return (
    <div className={styles.page}>
      <PageHeader path="~/projects" title={t('title')} />
      <div className={styles.shelfMeta}>
        <span>{t('count', { count: projectsData.length })}</span>
        <span className={styles.sampleNote}>{t('sampleNote')}</span>
      </div>
      <ProjectsList projects={projectsData} locale={locale} />
    </div>
  );
}
