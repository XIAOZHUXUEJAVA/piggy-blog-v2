import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import PhotosGallery from '@/components/photos/PhotosGallery';
import PageHeader from '@/components/ui/PageHeader';
import { localizedPageMetadata } from '@/i18n/page-metadata';
import { routing } from '@/i18n/routing';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'Photos' });
  return localizedPageMetadata(t('title'), t('description'), '/photos', locale);
}

export default async function PhotosPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations('Photos');

  return (
    <div className="pb-8 sm:pt-14 sm:pb-12">
      <PageHeader className="mb-8" path="~/photos" title={t('title')} />
      <PhotosGallery />
    </div>
  );
}
