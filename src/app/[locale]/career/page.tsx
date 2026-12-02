import { cacheLife } from 'next/cache';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import CareerHistory from '@/components/career/CareerHistory';
import CareerMotion from '@/components/career/CareerMotion';
import CareerProcess from '@/components/career/CareerProcess';
import styles from '@/components/career/CareerPage.module.css';
import PageHeader from '@/components/ui/PageHeader';
import careerData from '@/data/careerData';
import { localizedPageMetadata } from '@/i18n/page-metadata';
import { routing } from '@/i18n/routing';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'Career' });
  return localizedPageMetadata(t('title'), t('description'), '/career', locale);
}

async function getCareerDate() {
  'use cache';
  cacheLife('days');
  return new Date();
}

export default async function CareerPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const [t, now] = await Promise.all([
    getTranslations({ locale, namespace: 'Career' }),
    getCareerDate(),
  ]);

  return (
    <CareerMotion className={styles.page}>
      <PageHeader path="~/career" title={t('title')} />
      <CareerProcess entries={careerData} locale={locale} />
      <CareerHistory entries={careerData} now={now} locale={locale} />
    </CareerMotion>
  );
}
