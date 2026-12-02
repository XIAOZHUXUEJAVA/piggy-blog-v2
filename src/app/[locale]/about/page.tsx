import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import AboutProfile from '@/components/about/AboutProfile';
import styles from '@/components/about/AboutPage.module.css';
import PageHeader from '@/components/ui/PageHeader';
import { author, posts } from '@/data/published-content';
import { localizedPageMetadata } from '@/i18n/page-metadata';
import { routing } from '@/i18n/routing';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'About' });
  return localizedPageMetadata(t('title'), t('description'), '/about', locale);
}

export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'About' });

  return (
    <div className={styles.page}>
      <PageHeader className="mb-12" path="~/about" title={t('title')} />
      <AboutProfile author={author} postCount={posts.length} />
    </div>
  );
}
