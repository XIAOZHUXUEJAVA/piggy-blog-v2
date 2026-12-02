import { ArrowLeft } from 'lucide-react';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { localizedPageMetadata } from '@/i18n/page-metadata';
import { Link } from '@/i18n/navigation';
import projectsData from '@/data/projectsData';
import ProjectMeta, { ProjectIcon } from '@/components/projects/ProjectMeta';
import styles from '@/components/projects/ProjectsPage.module.css';

interface ProjectPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export function generateStaticParams() {
  return projectsData.map(({ slug }) => ({ slug }));
}

async function resolveProject(params: ProjectPageProps['params']) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const project = projectsData.find((item) => item.slug === slug);
  if (!project) notFound();
  return { project, locale };
}

export async function generateMetadata({ params }: ProjectPageProps) {
  const { project, locale } = await resolveProject(params);
  return localizedPageMetadata(project.title[locale], project.description[locale], '/projects/' + project.slug, locale);
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { project, locale } = await resolveProject(params);
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Projects' });

  return (
    <article className={`${styles.page} ${styles.detail}`}>
      <Link href="/projects" className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden="true" />
        {t('backToProjects')}
      </Link>
      <header className={styles.detailHeader}>
        <p className={styles.eyebrow}>{t('projectNote')}</p>
        <div className={styles.cardHeading}>
          <ProjectIcon icon={project.icon} />
          <h1 className={styles.pageTitle}>{project.title[locale]}</h1>
        </div>
        <p className={styles.summary}>{project.summary[locale]}</p>
        <ProjectMeta project={project} locale={locale} />
      </header>
      <div className={styles.detailBody}>
        <p className={styles.sampleNote}>{t('sampleNote')}</p>
        <p>{project.description[locale]}</p>
        <h2>{t('goal')}</h2>
        <p>{project.goal[locale]}</p>
        <h2>{t('features')}</h2>
        <ul>
          {project.features.map((feature) => (
            <li key={feature.en}>{feature[locale]}</li>
          ))}
        </ul>
        <h2>{t('next')}</h2>
        <p>{project.next[locale]}</p>
      </div>
    </article>
  );
}
