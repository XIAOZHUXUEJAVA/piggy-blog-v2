import type { Metadata } from 'next';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowLeft } from 'lucide-react';
import '@/css/prism.css';
import 'katex/dist/katex.css';
import 'react-medium-image-zoom/dist/styles.css';
import 'remark-github-blockquote-alert/alert.css';
import BackgroundToggle from '@/components/header/BackgroundToggle';
import LanguageSwitcher from '@/components/header/LanguageSwitcher';
import PiggyLogo from '@/components/header/PiggyLogo';
import ThemeSwitcher from '@/components/header/ThemeSwitcher';
import { getPathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import PaperDocument from '../../PaperDocument';
import styles from '../Admin.module.css';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<'/admin/[locale]'>): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: 'Admin' });

  return {
    title: `${t('title')} · Piggy Blog`,
    icons: { icon: '/static/favicons/tennis-racquet.png' },
    robots: { index: false, follow: false },
  };
}

export default async function AdminLayout({ children, params }: LayoutProps<'/admin/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const [t, { AboutStudio, Admin, Background, Languages, Navigation, Post, Theme }] = await Promise.all([
    getTranslations({ locale, namespace: 'Admin' }),
    getMessages({ locale }),
  ]);
  return (
    <PaperDocument lang={locale === 'zh' ? 'zh-CN' : 'en'}>
      <NextIntlClientProvider locale={locale} timeZone="Asia/Shanghai" messages={{ AboutStudio, Admin, Background, Languages, Navigation, Post, Theme }}>
        <header className="paper-header sticky top-0 z-40">
          <div className={`paper-header-shell site-container ${styles.siteHeader}`}>
            <div className={styles.brand}>
              <PiggyLogo className="paper-header-logo fill-paper-ink" />
              <span className="paper-header-brand">PiggyBlog</span>
            </div>
            <div className={styles.headerActions}>
              <NextLink href={getPathname({ href: '/', locale })} className={`paper-nav-link ${styles.backLink}`}>
                <ArrowLeft size={16} aria-hidden="true" />
                {t('back')}
              </NextLink>
              <ThemeSwitcher />
              <BackgroundToggle />
              <LanguageSwitcher canonicalPath="/admin" />
            </div>
          </div>
        </header>
        <main className={`site-container ${styles.main}`}>{children}</main>
      </NextIntlClientProvider>
    </PaperDocument>
  );
}
