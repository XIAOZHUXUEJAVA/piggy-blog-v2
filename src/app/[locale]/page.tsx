import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { author, posts } from '@/data/published-content';
import { routing } from '@/i18n/routing';
import Home from './Home';

export async function generateMetadata({ params }: PageProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  return {
    alternates: {
      canonical: locale === 'zh' ? '/' : '/en',
      languages: { 'zh-CN': '/', en: '/en' },
      types: { 'application/rss+xml': '/feed.xml' },
    },
  };
}

export default async function Page({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return <Home author={author} posts={posts} />;
}
